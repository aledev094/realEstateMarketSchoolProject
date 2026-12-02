package realEstateMarket.identity_service;
import org.junit.jupiter.api.Test;
import realEstateMarket.identity_service.service.*;
import realEstateMarket.identity_service.repository.*;
import realEstateMarket.identity_service.security.*;
import realEstateMarket.identity_service.client.*;
import realEstateMarket.identity_service.dto.*;
import realEstateMarket.identity_service.entity.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;
import static org.junit.jupiter.api.Assertions.*;
class RegistrationWorkflowTests {
 @Test void registrationCreatesBuyerAndNamedProfileAndNeverPromotesRequestedAdmin() {
  var accounts=mock(AccountRepository.class);var encoder=mock(PasswordEncoder.class);var jwt=mock(JwtService.class);var refresh=mock(RefreshTokenRepository.class);var tokens=mock(VerificationTokenRepository.class);var email=mock(EmailService.class);var profiles=mock(ProfileServiceClient.class);
  when(encoder.encode("password")).thenReturn("hashed");
  when(accounts.save(any())).thenAnswer(call->{Account a=call.getArgument(0);a.setId("new-account");return a;});
  when(refresh.save(any())).thenAnswer(call->call.getArgument(0));when(jwt.generateToken(any(),any(),any(),any())).thenReturn("signed-token");
  var service=new AuthService(accounts,encoder,jwt,refresh,tokens,email,profiles);
  org.springframework.test.util.ReflectionTestUtils.setField(service,"requireEmailVerification",false);
  var request=new RegisterRequest();request.setEmail("new@example.com");request.setPhoneNumber("0901234567");request.setPassword("password");request.setFullName("New Member");request.setRole("ADMIN");
  assertEquals("signed-token",service.register(request).getToken());
  verify(accounts).save(argThat(a->"BUYER".equals(a.getRole()) && "hashed".equals(a.getPasswordHash())));
  verify(profiles).createProfile(argThat(p->"New Member".equals(p.getFullName()) && "new-account".equals(p.getAccountId())));
 }
 @Test void signedSessionsRejectForgedTokens() {
  var jwt=new JwtService();assertEquals("account",jwt.accountId("Bearer "+jwt.generateToken("0901234567","test@example.com","BUYER","account")));
  assertThrows(org.springframework.web.server.ResponseStatusException.class,()->jwt.accountId("Bearer fake"));
 }
}
