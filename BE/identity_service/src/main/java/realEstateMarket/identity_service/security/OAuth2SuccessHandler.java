package realEstateMarket.identity_service.security;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import realEstateMarket.identity_service.client.ProfileServiceClient;
import realEstateMarket.identity_service.dto.CreateProfileRequest;
import realEstateMarket.identity_service.entity.Account;
import realEstateMarket.identity_service.repository.AccountRepository;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

@Component
@RequiredArgsConstructor
public class OAuth2SuccessHandler extends SimpleUrlAuthenticationSuccessHandler {

    private final AccountRepository accountRepository;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;
    private final ProfileServiceClient profileServiceClient;

    @Value("${app.frontend.redirect-url:http://localhost:5500/FE/oauth2-redirect.html}")
    private String defaultRedirectUrl;

    @Value("${app.internal-key:landvista-internal-secret-key}")
    private String internalKey;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response, Authentication authentication) throws IOException, ServletException {
        OAuth2User oAuth2User = (OAuth2User) authentication.getPrincipal();

        String rawEmail = oAuth2User.getAttribute("email");
        String email = rawEmail == null ? null : rawEmail.trim().toLowerCase(Locale.ROOT);
        String name = oAuth2User.getAttribute("name");

        String redirectUrl = System.getenv("FRONTEND_OAUTH2_REDIRECT_URL");
        if (redirectUrl == null || redirectUrl.isBlank()) {
            redirectUrl = defaultRedirectUrl;
        }
        String delimiter = redirectUrl.contains("?") ? "&" : "?";

        Optional<Account> existingAccountOpt = accountRepository.findByEmailOrPhoneNumber(email, email);
        Account account;

        if (existingAccountOpt.isPresent()) {
            account = existingAccountOpt.get();

            if ("LOCKED".equalsIgnoreCase(account.getStatus())) {
                getRedirectStrategy().sendRedirect(request, response, redirectUrl + delimiter + "error=Tài+khoản+của+bạn+đã+bị+khóa");
                return;
            }

            if ("UNVERIFIED".equals(account.getStatus())) {
                account.setStatus("ACTIVE");
            }

            account.setUpdatedAt(LocalDateTime.now());
            account = accountRepository.save(account);
        } else {
            Account newAccount = Account.builder()
                    .email(email)
                    .phoneNumber("G-" + UUID.randomUUID().toString().substring(0, 8))
                    .passwordHash(passwordEncoder.encode(UUID.randomUUID().toString()))
                    .role("BUYER")
                    .status("ACTIVE")
                    .build();

            account = accountRepository.save(newAccount);

            try {
                profileServiceClient.createProfile(internalKey, CreateProfileRequest.builder()
                        .accountId(account.getId())
                        .email(email)
                        .phoneNumber(account.getPhoneNumber())
                        .fullName(name)
                        .build());
            } catch (Exception e) {
                logger.error("Không thể tạo profile tự động cho user Google", e);
                getRedirectStrategy().sendRedirect(request, response, redirectUrl + delimiter + "error=Không+thể+tạo+hồ+sơ+tài+khoản");
                return;
            }
        }

        String token = jwtService.generateToken(account.getPhoneNumber(), account.getEmail(), account.getRole(), account.getId());
        String targetUrl = redirectUrl + delimiter + "token=" + token;

        getRedirectStrategy().sendRedirect(request, response, targetUrl);
    }
}