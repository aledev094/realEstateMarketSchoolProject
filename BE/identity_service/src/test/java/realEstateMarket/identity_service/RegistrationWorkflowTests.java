package realEstateMarket.identity_service;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;
import realEstateMarket.identity_service.client.ProfileServiceClient;
import realEstateMarket.identity_service.dto.RegisterRequest;
import realEstateMarket.identity_service.entity.Account;
import realEstateMarket.identity_service.repository.AccountRepository;
import realEstateMarket.identity_service.repository.RefreshTokenRepository;
import realEstateMarket.identity_service.repository.VerificationTokenRepository;
import realEstateMarket.identity_service.security.JwtService;
import realEstateMarket.identity_service.service.AuthService;
import realEstateMarket.identity_service.service.EmailService;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class RegistrationWorkflowTests {

    @Test
    void registrationCreatesBuyerAndNamedProfileAndNeverPromotesRequestedAdmin() {
        var accounts = mock(AccountRepository.class);
        var encoder = mock(PasswordEncoder.class);
        var jwt = mock(JwtService.class);
        var refresh = mock(RefreshTokenRepository.class);
        var tokens = mock(VerificationTokenRepository.class);
        var email = mock(EmailService.class);
        var profiles = mock(ProfileServiceClient.class);

        when(encoder.encode("password")).thenReturn("hashed");
        when(accounts.save(any())).thenAnswer(call -> {
            Account a = call.getArgument(0);
            a.setId("new-account");
            return a;
        });
        when(refresh.save(any())).thenAnswer(call -> call.getArgument(0));
        when(jwt.generateToken(any(), any(), any(), any())).thenReturn("signed-token");

        var service = new AuthService(accounts, encoder, jwt, refresh, tokens, email, profiles);
        ReflectionTestUtils.setField(service, "requireEmailVerification", false);
        ReflectionTestUtils.setField(service, "internalKey", "landvista-internal-secret-key");

        var request = new RegisterRequest();
        request.setEmail("new@example.com");
        request.setPhoneNumber("0901234567");
        request.setPassword("password");
        request.setFullName("New Member");
        request.setRole("ADMIN");

        assertEquals("signed-token", service.register(request).getToken());
        verify(accounts).save(argThat(a -> "BUYER".equals(a.getRole()) && "hashed".equals(a.getPasswordHash())));
        verify(profiles).createProfile(anyString(), argThat(p -> "New Member".equals(p.getFullName()) && "new-account".equals(p.getAccountId())));
    }

    @Test
    void signedSessionsRejectForgedTokens() {
        var jwt = new JwtService();
        assertEquals("account", jwt.accountId("Bearer " + jwt.generateToken("0901234567", "test@example.com", "BUYER", "account")));
        assertThrows(org.springframework.web.server.ResponseStatusException.class, () -> jwt.accountId("Bearer fake"));
    }
}