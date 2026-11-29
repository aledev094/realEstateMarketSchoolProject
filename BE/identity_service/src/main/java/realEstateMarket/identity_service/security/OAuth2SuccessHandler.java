package realEstateMarket.identity_service.security;

import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import realEstateMarket.identity_service.client.ProfileServiceClient;
import realEstateMarket.identity_service.dto.CreateProfileRequest;
import realEstateMarket.identity_service.entity.Account;
import realEstateMarket.identity_service.repository.AccountRepository;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Component
@RequiredArgsConstructor
public class OAuth2SuccessHandler extends SimpleUrlAuthenticationSuccessHandler {

    private final AccountRepository accountRepository;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;
    private final ProfileServiceClient profileServiceClient;

    @org.springframework.beans.factory.annotation.Value("${app.frontend.redirect-url:http://localhost:5500/FE/oauth2-redirect.html}")
    private String defaultRedirectUrl;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response, Authentication authentication) throws IOException, ServletException {
        OAuth2User oAuth2User = (OAuth2User) authentication.getPrincipal();

        // Lấy thông tin Google trả về
        String email = oAuth2User.getAttribute("email");
        String name = oAuth2User.getAttribute("name");

        String redirectUrl = System.getenv("FRONTEND_OAUTH2_REDIRECT_URL");
        if (redirectUrl == null || redirectUrl.isBlank()) {
            redirectUrl = defaultRedirectUrl;
        }
        String delimiter = redirectUrl.contains("?") ? "&" : "?";

        // Kiểm tra xem email này đã đăng ký trong DB chưa
        Optional<Account> existingAccountOpt = accountRepository.findByEmailOrPhoneNumber(email, email);
        Account account;

        if (existingAccountOpt.isPresent()) {
            // NẾU TÀI KHOẢN ĐÃ TỒN TẠI
            account = existingAccountOpt.get();

            if ("LOCKED".equalsIgnoreCase(account.getStatus())) {
                getRedirectStrategy().sendRedirect(request, response, redirectUrl + delimiter + "error=Tài+khoản+của+bạn+đã+bị+khóa");
                return;
            }

            // 1. Nếu trước đó họ đăng ký chay nhưng chưa xác thực email, giờ dùng Google thì tự động Active luôn
            if ("UNVERIFIED".equals(account.getStatus())) {
                account.setStatus("ACTIVE");
            }

            // 2. Ép cập nhật thời gian và lưu lại vào DB để kích hoạt @PreUpdate
            account.setUpdatedAt(LocalDateTime.now());
            account = accountRepository.save(account);

        } else {
            // NẾU TÀI KHOẢN CHƯA TỒN TẠI -> TẠO MỚI
            Account newAccount = Account.builder()
                    .email(email)
                    .phoneNumber("G-" + UUID.randomUUID().toString().substring(0, 8))
                    .passwordHash(passwordEncoder.encode(UUID.randomUUID().toString()))
                    .role("BUYER")
                    .status("ACTIVE")
                    .build();

            account = accountRepository.save(newAccount);

            try {
                profileServiceClient.createProfile(CreateProfileRequest.builder()
                        .accountId(account.getId())
                        .email(email)
                        .phoneNumber(account.getPhoneNumber())
                        .fullName(name)
                        .build());
            } catch (Exception e) {
                logger.error("Không thể tạo profile tự động cho user Google");
            }
        }

        // Tạo JWT Access Token
        String token = jwtService.generateToken(account.getPhoneNumber(), account.getEmail(), account.getRole(), account.getId());

        // Chuyển hướng người dùng về lại Frontend (kèm theo token trên đường dẫn)
        String targetUrl = redirectUrl + delimiter + "token=" + token;

        getRedirectStrategy().sendRedirect(request, response, targetUrl);
    }
}