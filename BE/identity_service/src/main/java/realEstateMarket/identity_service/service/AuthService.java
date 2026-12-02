package realEstateMarket.identity_service.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import realEstateMarket.identity_service.client.ProfileServiceClient;
import realEstateMarket.identity_service.dto.AuthResponse;
import realEstateMarket.identity_service.dto.ChangeEmailRequest;
import realEstateMarket.identity_service.dto.LoginRequest;
import realEstateMarket.identity_service.dto.RegisterRequest;
import realEstateMarket.identity_service.dto.CreateProfileRequest;
import realEstateMarket.identity_service.entity.Account;
import realEstateMarket.identity_service.entity.RefreshToken;
import realEstateMarket.identity_service.entity.VerificationToken;
import realEstateMarket.identity_service.repository.AccountRepository;
import realEstateMarket.identity_service.repository.RefreshTokenRepository;
import realEstateMarket.identity_service.repository.VerificationTokenRepository;
import realEstateMarket.identity_service.security.JwtService;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j // Thêm Slf4j để ghi log lỗi nếu Feign Client gọi thất bại
public class AuthService {

    @org.springframework.beans.factory.annotation.Value("${app.registration.require-email-verification:true}")
    private boolean requireEmailVerification = true;
    private final AccountRepository accountRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenRepository refreshTokenRepository;
    private final VerificationTokenRepository verificationTokenRepository;
    private final EmailService emailService;
    private final ProfileServiceClient profileServiceClient;

    @Transactional // Thêm Transactional để đảm bảo lưu account và token đồng bộ
    public AuthResponse register(RegisterRequest request) {
        if (request.getEmail() == null || !request.getEmail().matches("[^@\\s]+@[^@\\s]+[.][^@\\s]+") || request.getPhoneNumber() == null || !request.getPhoneNumber().matches("[0-9]{10}") || request.getPassword() == null || request.getPassword().length() < 6)
            throw new IllegalArgumentException("Email, số điện thoại hoặc mật khẩu không hợp lệ.");
        request.setEmail(request.getEmail().trim().toLowerCase(java.util.Locale.ROOT));
        if (accountRepository.existsByPhoneNumber(request.getPhoneNumber())) {
            throw new RuntimeException("Số điện thoại đã tồn tại!");
        }
        if (accountRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email đã được sử dụng!");
        }

        String status = requireEmailVerification ? "UNVERIFIED" : "ACTIVE";

        Account account = Account.builder()
                .email(request.getEmail())
                .phoneNumber(request.getPhoneNumber())
                .passwordHash(passwordEncoder.encode(request.getPassword())) // Mã hóa mật khẩu
                .role("BUYER")
                .status(status)
                .build();

        Account savedAccount = accountRepository.save(account);

        // --- GỌI SANG PROFILE-SERVICE ĐỂ TẠO HỒ SƠ MẶC ĐỊNH ---
        try {
            CreateProfileRequest profileReq = CreateProfileRequest.builder()
                    .accountId(savedAccount.getId())
                    .email(savedAccount.getEmail())
                    .phoneNumber(savedAccount.getPhoneNumber())
                    .fullName(request.getFullName() == null ? "Người dùng mới" : request.getFullName())
                    .build();

            profileServiceClient.createProfile(profileReq);
            log.info("Đã tạo tự động Profile cho account: {}", savedAccount.getId());
        } catch (Exception e) {
            // Dùng try-catch để nếu profile-service chưa chạy, tài khoản vẫn được tạo thành công
            throw new RuntimeException("Không tạo được hồ sơ tài khoản. Vui lòng thử lại.", e);
        }
        // --------------------------------------------------------

        String tokenCode = UUID.randomUUID().toString();
        VerificationToken vToken = VerificationToken.builder()
                .accountId(account.getId())
                .tokenCode(tokenCode)
                .type("VERIFY_EMAIL")
                .expiresAt(LocalDateTime.now().plusHours(24)) // Hạn 24 giờ
                .build();
        verificationTokenRepository.save(vToken);

        // Gửi email
        String content = "Chào mừng bạn đến với sàn giao dịch Bất động sản!\nMã kích hoạt tài khoản của bạn là: " + tokenCode;
        if (requireEmailVerification) emailService.sendEmail(account.getEmail(), "Kích hoạt tài khoản", content);

        if (requireEmailVerification) {
            return AuthResponse.builder().message("Đăng ký thành công! Vui lòng kiểm tra email để kích hoạt tài khoản trước khi đăng nhập.").build();
        }
        // Sinh token ngay sau khi đăng ký thành công
        String token = jwtService.generateToken(savedAccount.getPhoneNumber(),savedAccount.getEmail(), savedAccount.getRole(), savedAccount.getId());
        RefreshToken refreshToken = createRefreshToken(savedAccount); // Sinh Refresh Token

        return AuthResponse.builder()
                .token(token)
                .refreshToken(refreshToken.getToken())
                .message(requireEmailVerification ? "Đăng ký thành công! Vui lòng kiểm tra email để kích hoạt tài khoản trước khi đăng nhập." : "Đăng ký thành công!")
                .build();
    }

    public AuthResponse login(LoginRequest request) {
        if (request.getLoginIdentifier() == null || request.getLoginIdentifier().trim().isEmpty()) {
            throw new RuntimeException("Vui lòng nhập Email hoặc Số điện thoại!");
        }
        if (request.getPassword() == null || request.getPassword().trim().isEmpty()) {
            throw new RuntimeException("Vui lòng nhập mật khẩu!");
        }

        // Lớp bảo vệ 2: Kiểm tra sai Email hoặc sai Số điện thoại
        Account account = accountRepository.findByEmailOrPhoneNumber(request.getLoginIdentifier(), request.getLoginIdentifier())
                .orElseThrow(() -> new RuntimeException("Tài khoản không tồn tại hoặc sai thông tin đăng nhập!"));

        // Lớp bảo vệ 3: Kiểm tra sai Mật khẩu
        if (!passwordEncoder.matches(request.getPassword(), account.getPasswordHash())) {
            throw new RuntimeException("Mật khẩu không chính xác!");
        }

        // Lớp bảo vệ 4: Kiểm tra trạng thái tài khoản (Bức tường UNVERIFIED)
        if ("UNVERIFIED".equalsIgnoreCase(account.getStatus())) {
            throw new RuntimeException("Tài khoản chưa được kích hoạt. Vui lòng kiểm tra email lấy mã xác thực!");
        }
        if ("LOCKED".equalsIgnoreCase(account.getStatus())) {
            throw new RuntimeException("Tài khoản của bạn đã bị khóa!");
        }

        String token = jwtService.generateToken(account.getPhoneNumber(),account.getEmail(), account.getRole(), account.getId());
        RefreshToken refreshToken = createRefreshToken(account);
        return AuthResponse.builder()
                .token(token)
                .refreshToken(refreshToken.getToken())
                .message("Đăng nhập thành công!")
                .build();
    }

    public AuthResponse logout(String refreshToken) {
        // Tìm và xóa Refresh Token khỏi DB
        refreshTokenRepository.findByToken(refreshToken)
                .ifPresent(refreshTokenRepository::delete);

        return AuthResponse.builder()
                .message("Đăng xuất thành công!")
                .build();
    }

    // Hàm tạo và lưu Refresh Token (Hạn 7 ngày)
    private RefreshToken createRefreshToken(Account account) {
        // Xóa các token cũ của user này để tránh rác DB
        refreshTokenRepository.deleteByAccountId(account.getId());

        RefreshToken refreshToken = RefreshToken.builder()
                .accountId(account.getId()) // Dùng ID kiểu String theo thiết kế của bạn
                .token(UUID.randomUUID().toString())
                .expiresAt(LocalDateTime.now().plusDays(7)) // Dùng LocalDateTime
                .revoked(false) // Mặc định chưa bị thu hồi
                .build();

        return refreshTokenRepository.save(refreshToken);
    }

    // Hàm cấp lại Access Token mới
    public AuthResponse refreshToken(String requestRefreshToken) {
        return refreshTokenRepository.findByToken(requestRefreshToken)
                .map(token -> {
                    // Kiểm tra token đã bị thu hồi hoặc hết hạn chưa
                    if (token.isRevoked() || token.getExpiresAt().isBefore(LocalDateTime.now())) {
                        refreshTokenRepository.delete(token);
                        throw new RuntimeException("Refresh token đã hết hạn hoặc bị thu hồi. Vui lòng đăng nhập lại!");
                    }
                    return token;
                })
                // Tìm Account dựa trên accountId lưu trong token
                .map(token -> accountRepository.findById(token.getAccountId())
                        .orElseThrow(() -> new RuntimeException("Không tìm thấy tài khoản!")))
                .map(account -> {
                    if (!"ACTIVE".equalsIgnoreCase(account.getStatus())) {
                        refreshTokenRepository.deleteByAccountId(account.getId());
                        throw new RuntimeException("Tài khoản chưa kích hoạt hoặc đã bị khóa!");
                    }
                    // Cấp lại Access Token mới
                    String newToken = jwtService.generateToken(account.getPhoneNumber(), account.getEmail(), account.getRole(), account.getId());
                    return AuthResponse.builder()
                            .token(newToken)
                            .refreshToken(requestRefreshToken) // Tiếp tục dùng refresh token cũ
                            .message("Cấp lại token thành công!")
                            .build();
                })
                .orElseThrow(() -> new RuntimeException("Refresh token không hợp lệ!"));
    }

    @Transactional
    public AuthResponse changePassword(String accountId, String currentPassword, String newPassword) {
        if (currentPassword == null || currentPassword.isBlank()) {
            throw new RuntimeException("Vui lòng nhập mật khẩu hiện tại!");
        }
        if (newPassword == null || newPassword.length() < 6) {
            throw new RuntimeException("Mật khẩu mới phải có ít nhất 6 ký tự!");
        }
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy tài khoản!"));
        if ("LOCKED".equalsIgnoreCase(account.getStatus())) {
            throw new RuntimeException("Tài khoản đã bị khóa!");
        }
        if (!passwordEncoder.matches(currentPassword, account.getPasswordHash())) {
            throw new RuntimeException("Mật khẩu hiện tại không chính xác!");
        }
        account.setPasswordHash(passwordEncoder.encode(newPassword));
        accountRepository.save(account);
        refreshTokenRepository.deleteByAccountId(account.getId());
        String freshToken = jwtService.generateToken(account.getPhoneNumber(), account.getEmail(), account.getRole(), account.getId());
        RefreshToken freshRefresh = createRefreshToken(account);
        return AuthResponse.builder()
                .token(freshToken)
                .refreshToken(freshRefresh.getToken())
                .message("Đổi mật khẩu thành công!")
                .build();
    }

    public AuthResponse forgotPassword(String email) {
        Account account = accountRepository.findByEmailOrPhoneNumber(email, email)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy tài khoản với email này!"));

        verificationTokenRepository.deleteByAccountIdAndType(account.getId(), "RESET_PASSWORD");

        String tokenCode = UUID.randomUUID().toString();

        VerificationToken verificationToken = VerificationToken.builder()
                .accountId(account.getId())
                .tokenCode(tokenCode)
                .type("RESET_PASSWORD")
                .expiresAt(LocalDateTime.now().plusMinutes(15))
                .build();

        verificationTokenRepository.save(verificationToken);

        // Gọi hàm gửi email thực tế
        String subject = "Mã khôi phục mật khẩu";
        String content = "Mã khôi phục mật khẩu của bạn là: " + tokenCode + "\n\nMã này sẽ hết hạn trong 15 phút. Vui lòng không chia sẻ mã này với bất kỳ ai.";
        emailService.sendEmail(email, subject, content);

        return AuthResponse.builder()
                .message("Mã khôi phục mật khẩu đã được gửi đến email của bạn!")
                .build();
    }

    public AuthResponse resetPassword(String tokenCode, String newPassword) {
        // Tìm token theo đúng mã và đúng loại là RESET_PASSWORD
        VerificationToken verificationToken = verificationTokenRepository.findByTokenCodeAndType(tokenCode, "RESET_PASSWORD")
                .orElseThrow(() -> new RuntimeException("Mã khôi phục không hợp lệ hoặc không đúng loại!"));

        if (verificationToken.getExpiresAt().isBefore(LocalDateTime.now())) {
            verificationTokenRepository.delete(verificationToken);
            throw new RuntimeException("Mã khôi phục đã hết hạn. Vui lòng yêu cầu lại!");
        }

        Account account = accountRepository.findById(verificationToken.getAccountId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy tài khoản!"));

        account.setPasswordHash(passwordEncoder.encode(newPassword));
        accountRepository.save(account);

        verificationTokenRepository.delete(verificationToken);

        return AuthResponse.builder()
                .message("Đặt lại mật khẩu thành công!")
                .build();
    }

    public AuthResponse verifyEmail(String tokenCode) {
        VerificationToken token = verificationTokenRepository.findByTokenCodeAndType(tokenCode, "VERIFY_EMAIL")
                .orElseThrow(() -> new RuntimeException("Mã xác thực không hợp lệ!"));

        if (token.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new RuntimeException("Mã xác thực đã hết hạn!");
        }

        Account account = accountRepository.findById(token.getAccountId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy tài khoản!"));

        if ("LOCKED".equals(account.getStatus())) throw new IllegalStateException("Tài khoản đã bị khóa; liên hệ quản trị viên.");
        // Kích hoạt tài khoản chưa xác minh; không mở khóa tài khoản quản trị đã khóa.
        account.setStatus("ACTIVE");
        accountRepository.save(account);

        // Xóa token đã dùng
        verificationTokenRepository.delete(token);

        return AuthResponse.builder()
                .message("Kích hoạt tài khoản thành công! Bạn có thể đăng nhập ngay bây giờ.")
                .build();
    }

    public AuthResponse changeEmail(ChangeEmailRequest request) {
        // 1. Xác minh tài khoản và mật khẩu
        Account account = accountRepository.findByEmailOrPhoneNumber(request.getCurrentEmail(), request.getCurrentEmail())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy tài khoản!"));

        if (!passwordEncoder.matches(request.getPassword(), account.getPasswordHash())) {
            throw new RuntimeException("Mật khẩu không chính xác!");
        }

        // 2. Kiểm tra email mới đã có ai dùng chưa
        if (accountRepository.findByEmailOrPhoneNumber(request.getNewEmail(), request.getNewEmail()).isPresent()) {
            throw new RuntimeException("Email mới đã được sử dụng bởi tài khoản khác!");
        }

        // 3. Cập nhật email và ép trạng thái về chờ xác thực
        account.setEmail(request.getNewEmail());
        account.setStatus("UNVERIFIED");
        accountRepository.save(account);

        // 4. Xóa mã xác thực cũ (nếu có) để tránh xung đột
        verificationTokenRepository.deleteByAccountIdAndType(account.getId(), "VERIFY_EMAIL");

        // 5. Sinh mã mới và gửi vào email mới
        String tokenCode = UUID.randomUUID().toString();
        verificationTokenRepository.save(VerificationToken.builder()
                .accountId(account.getId())
                .tokenCode(tokenCode)
                .type("VERIFY_EMAIL")
                .expiresAt(LocalDateTime.now().plusHours(24))
                .build());

        emailService.sendEmail(request.getNewEmail(), "Xác thực Email mới",
                "Mã xác thực cho email mới của bạn là: " + tokenCode);

        // (Tùy chọn) Xóa Refresh Token hiện tại để ép người dùng phải đăng nhập lại sau khi đổi email
        refreshTokenRepository.deleteByAccountId(account.getId());

        return AuthResponse.builder()
                .message("Đổi email thành công! Vui lòng kiểm tra hộp thư mới để kích hoạt lại tài khoản.")
                .build();
    }
}