package realEstateMarket.identity_service.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import realEstateMarket.identity_service.client.ProfileServiceClient;
import realEstateMarket.identity_service.dto.*;
import realEstateMarket.identity_service.entity.Account;
import realEstateMarket.identity_service.entity.RefreshToken;
import realEstateMarket.identity_service.entity.VerificationToken;
import realEstateMarket.identity_service.repository.AccountRepository;
import realEstateMarket.identity_service.repository.RefreshTokenRepository;
import realEstateMarket.identity_service.repository.VerificationTokenRepository;
import realEstateMarket.identity_service.security.JwtService;

import java.time.LocalDateTime;
import java.util.Locale;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    @Value("${profile-service.url:http://localhost:8082}")
    private String profileServiceUrl;

    private static final String EMAIL_REGEX = "[^@\\s]+@[^@\\s]+[.][^@\\s]+";

    @Value("${app.registration.require-email-verification:true}")
    private boolean requireEmailVerification = true;

    @Value("${app.internal-key:landvista-internal-secret-key}")
    private String internalKey;

    private final AccountRepository accountRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenRepository refreshTokenRepository;
    private final VerificationTokenRepository verificationTokenRepository;
    private final EmailService emailService;
    private final ProfileServiceClient profileServiceClient;

    private String normalizeIdentifier(String raw) {
        String s = raw == null ? "" : raw.trim();
        return s.contains("@") ? s.toLowerCase(Locale.ROOT) : s;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (request.getEmail() == null || !request.getEmail().trim().matches(EMAIL_REGEX)
                || request.getPhoneNumber() == null || !request.getPhoneNumber().trim().matches("[0-9]{10}")
                || request.getPassword() == null || request.getPassword().length() < 6) {
            throw new IllegalArgumentException("Email, số điện thoại hoặc mật khẩu không hợp lệ.");
        }
        String normalizedEmail = request.getEmail().trim().toLowerCase(Locale.ROOT);
        String phone = request.getPhoneNumber().trim();

        if (accountRepository.existsByPhoneNumber(phone)) {
            throw new RuntimeException("Số điện thoại đã tồn tại!");
        }
        if (accountRepository.existsByEmail(normalizedEmail)) {
            throw new RuntimeException("Email đã được sử dụng!");
        }

        String status = requireEmailVerification ? "UNVERIFIED" : "ACTIVE";

        Account account = Account.builder()
                .email(normalizedEmail)
                .phoneNumber(phone)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .role("BUYER")
                .status(status)
                .build();

        Account savedAccount = accountRepository.save(account);

        try {
            CreateProfileRequest profileReq = CreateProfileRequest.builder()
                    .accountId(savedAccount.getId())
                    .email(savedAccount.getEmail())
                    .phoneNumber(savedAccount.getPhoneNumber())
                    .fullName(request.getFullName() == null ? "Người dùng mới" : request.getFullName().trim())
                    .build();

            profileServiceClient.createProfile(internalKey, profileReq);
            log.info("Đã tạo tự động Profile cho account: {}", savedAccount.getId());
        } catch (Exception e) {
            throw new RuntimeException("Không tạo được hồ sơ tài khoản. Vui lòng thử lại.", e);
        }

        String tokenCode = UUID.randomUUID().toString();
        VerificationToken vToken = VerificationToken.builder()
                .accountId(savedAccount.getId())
                .tokenCode(tokenCode)
                .type("VERIFY_EMAIL")
                .expiresAt(LocalDateTime.now().plusHours(24))
                .build();
        verificationTokenRepository.save(vToken);

        String content = "Chào mừng bạn đến với sàn giao dịch Bất động sản!\nMã kích hoạt tài khoản của bạn là: " + tokenCode;
        if (requireEmailVerification) {
            emailService.sendEmail(savedAccount.getEmail(), "Kích hoạt tài khoản", content);
            return AuthResponse.builder()
                    .message("Đăng ký thành công! Vui lòng kiểm tra email để kích hoạt tài khoản trước khi đăng nhập.")
                    .build();
        }

        String token = jwtService.generateToken(savedAccount.getPhoneNumber(), savedAccount.getEmail(), savedAccount.getRole(), savedAccount.getId());
        RefreshToken refreshToken = createRefreshToken(savedAccount);

        return AuthResponse.builder()
                .token(token)
                .refreshToken(refreshToken.getToken())
                .message("Đăng ký thành công!")
                .build();
    }

    public AuthResponse login(LoginRequest request) {
        if (request.getLoginIdentifier() == null || request.getLoginIdentifier().trim().isEmpty()) {
            throw new RuntimeException("Vui lòng nhập Email hoặc Số điện thoại!");
        }
        if (request.getPassword() == null || request.getPassword().trim().isEmpty()) {
            throw new RuntimeException("Vui lòng nhập mật khẩu!");
        }

        String identifier = normalizeIdentifier(request.getLoginIdentifier());

        Account account = accountRepository.findByEmailOrPhoneNumber(identifier, identifier)
                .orElseThrow(() -> new RuntimeException("Tài khoản không tồn tại hoặc sai thông tin đăng nhập!"));

        if (!passwordEncoder.matches(request.getPassword(), account.getPasswordHash())) {
            throw new RuntimeException("Mật khẩu không chính xác!");
        }

        if ("UNVERIFIED".equalsIgnoreCase(account.getStatus())) {
            throw new RuntimeException("Tài khoản chưa được kích hoạt. Vui lòng kiểm tra email lấy mã xác thực!");
        }
        if ("LOCKED".equalsIgnoreCase(account.getStatus())) {
            throw new RuntimeException("Tài khoản của bạn đã bị khóa!");
        }

        String token = jwtService.generateToken(account.getPhoneNumber(), account.getEmail(), account.getRole(), account.getId());
        RefreshToken refreshToken = createRefreshToken(account);
        return AuthResponse.builder()
                .token(token)
                .refreshToken(refreshToken.getToken())
                .message("Đăng nhập thành công!")
                .build();
    }

    public AuthResponse logout(String refreshToken) {
        refreshTokenRepository.findByToken(refreshToken)
                .ifPresent(refreshTokenRepository::delete);

        return AuthResponse.builder()
                .message("Đăng xuất thành công!")
                .build();
    }

    private RefreshToken createRefreshToken(Account account) {
        refreshTokenRepository.deleteByAccountId(account.getId());

        RefreshToken refreshToken = RefreshToken.builder()
                .accountId(account.getId())
                .token(UUID.randomUUID().toString())
                .expiresAt(LocalDateTime.now().plusDays(7))
                .revoked(false)
                .build();

        return refreshTokenRepository.save(refreshToken);
    }

    public AuthResponse refreshToken(String requestRefreshToken) {
        return refreshTokenRepository.findByToken(requestRefreshToken)
                .map(token -> {
                    if (token.isRevoked() || token.getExpiresAt().isBefore(LocalDateTime.now())) {
                        refreshTokenRepository.delete(token);
                        throw new RuntimeException("Refresh token đã hết hạn hoặc bị thu hồi. Vui lòng đăng nhập lại!");
                    }
                    return token;
                })
                .map(token -> accountRepository.findById(token.getAccountId())
                        .orElseThrow(() -> new RuntimeException("Không tìm thấy tài khoản!")))
                .map(account -> {
                    if (!"ACTIVE".equalsIgnoreCase(account.getStatus())) {
                        refreshTokenRepository.deleteByAccountId(account.getId());
                        throw new RuntimeException("Tài khoản chưa kích hoạt hoặc đã bị khóa!");
                    }
                    String newToken = jwtService.generateToken(account.getPhoneNumber(), account.getEmail(), account.getRole(), account.getId());
                    return AuthResponse.builder()
                            .token(newToken)
                            .refreshToken(requestRefreshToken)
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
        String normalized = normalizeIdentifier(email);
        String safeMessage = "Nếu email tồn tại trong hệ thống, mã khôi phục đã được gửi!";
        if (normalized.isBlank()) {
            return AuthResponse.builder().message(safeMessage).build();
        }

        var accountOpt = accountRepository.findByEmailOrPhoneNumber(normalized, normalized);
        if (accountOpt.isEmpty()) {
            return AuthResponse.builder().message(safeMessage).build();
        }

        Account account = accountOpt.get();
        verificationTokenRepository.deleteByAccountIdAndType(account.getId(), "RESET_PASSWORD");

        String tokenCode = UUID.randomUUID().toString();

        VerificationToken verificationToken = VerificationToken.builder()
                .accountId(account.getId())
                .tokenCode(tokenCode)
                .type("RESET_PASSWORD")
                .expiresAt(LocalDateTime.now().plusMinutes(15))
                .build();

        verificationTokenRepository.save(verificationToken);

        String subject = "Mã khôi phục mật khẩu";
        String content = "Mã khôi phục mật khẩu của bạn là: " + tokenCode + "\n\nMã này sẽ hết hạn trong 15 phút. Vui lòng không chia sẻ mã này với bất kỳ ai.";
        emailService.sendEmail(account.getEmail(), subject, content);

        return AuthResponse.builder()
                .message(safeMessage)
                .build();
    }

    @Transactional
    public AuthResponse resetPassword(String tokenCode, String newPassword) {
        if (newPassword == null || newPassword.length() < 6) {
            throw new RuntimeException("Mật khẩu mới phải có ít nhất 6 ký tự!");
        }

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
        refreshTokenRepository.deleteByAccountId(account.getId());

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

        if ("LOCKED".equals(account.getStatus())) {
            throw new IllegalStateException("Tài khoản đã bị khóa; liên hệ quản trị viên.");
        }
        account.setStatus("ACTIVE");
        accountRepository.save(account);

        verificationTokenRepository.delete(token);

        return AuthResponse.builder()
                .message("Kích hoạt tài khoản thành công! Bạn có thể đăng nhập ngay bây giờ.")
                .build();
    }

    @Transactional
    public AuthResponse changeEmail(String actorAccountId, ChangeEmailRequest request) {
        if (request.getNewEmail() == null || !request.getNewEmail().trim().matches(EMAIL_REGEX)) {
            throw new IllegalArgumentException("Email mới không hợp lệ!");
        }
        String normalizedNewEmail = request.getNewEmail().trim().toLowerCase(Locale.ROOT);
        String normalizedCurrentEmail = request.getCurrentEmail() == null ? null : normalizeIdentifier(request.getCurrentEmail());

        Account account = accountRepository.findById(actorAccountId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy tài khoản!"));

        if (normalizedCurrentEmail != null && !normalizedCurrentEmail.isBlank()
                && !normalizedCurrentEmail.equalsIgnoreCase(account.getEmail())) {
            throw new RuntimeException("Email hiện tại không khớp với tài khoản!");
        }

        if (request.getPassword() == null || !passwordEncoder.matches(request.getPassword(), account.getPasswordHash())) {
            throw new RuntimeException("Mật khẩu không chính xác!");
        }

        if (normalizedNewEmail.equalsIgnoreCase(account.getEmail())) {
            throw new RuntimeException("Email mới phải khác email hiện tại!");
        }

        if (accountRepository.findByEmailOrPhoneNumber(normalizedNewEmail, normalizedNewEmail).isPresent()) {
            throw new RuntimeException("Email mới đã được sử dụng bởi tài khoản khác!");
        }

        account.setEmail(normalizedNewEmail);
        account.setStatus("UNVERIFIED");
        accountRepository.save(account);
        syncEmailToProfileService(account.getId(), normalizedNewEmail);

        verificationTokenRepository.deleteByAccountIdAndType(account.getId(), "VERIFY_EMAIL");

        String tokenCode = UUID.randomUUID().toString();
        verificationTokenRepository.save(VerificationToken.builder()
                .accountId(account.getId())
                .tokenCode(tokenCode)
                .type("VERIFY_EMAIL")
                .expiresAt(LocalDateTime.now().plusHours(24))
                .build());

        emailService.sendEmail(normalizedNewEmail, "Xác thực Email mới",
                "Mã xác thực cho email mới của bạn là: " + tokenCode);

        refreshTokenRepository.deleteByAccountId(account.getId());

        return AuthResponse.builder()
                .message("Đổi email thành công! Vui lòng kiểm tra hộp thư mới để kích hoạt lại tài khoản.")
                .build();
    }

    @Transactional
    public void syncPhoneNumber(String accountId, String phoneNumber) {
        if (phoneNumber == null || !phoneNumber.trim().matches("[0-9]{10}")) {
            throw new IllegalArgumentException("Số điện thoại không hợp lệ.");
        }
        String normalizedPhone = phoneNumber.trim();
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy tài khoản!"));

        if (!normalizedPhone.equals(account.getPhoneNumber()) && accountRepository.existsByPhoneNumber(normalizedPhone)) {
            throw new RuntimeException("Số điện thoại đã được sử dụng bởi tài khoản khác!");
        }
        account.setPhoneNumber(normalizedPhone);
        accountRepository.save(account);
    }

    private void syncEmailToProfileService(String accountId, String email) {
        try {
            org.springframework.web.client.RestClient.create()
                    .patch()
                    .uri(profileServiceUrl + "/api/profiles/internal/account/" + accountId + "/email")
                    .header("X-Internal-Key", internalKey)
                    .body(java.util.Map.of("email", email))
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception e) {
            log.warn("Không đồng bộ được email mới sang profile-service cho account {}", accountId, e);
        }
    }
}