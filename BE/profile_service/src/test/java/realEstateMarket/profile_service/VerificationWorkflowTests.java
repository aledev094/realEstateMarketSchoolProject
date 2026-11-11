package realEstateMarket.profile_service;
import org.junit.jupiter.api.Test;
import realEstateMarket.profile_service.service.*;
import realEstateMarket.profile_service.repository.*;
import realEstateMarket.profile_service.entity.*;
import realEstateMarket.profile_service.dto.request.*;
import java.util.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;
import static org.junit.jupiter.api.Assertions.*;
class VerificationWorkflowTests {
 @Test void submitReviewUpdatesOnlyApplicantAndPreventsRepeatedDecisions() {
  var requests=mock(SellerVerificationRepository.class);var profiles=mock(ProfileRepository.class);
  var owner=Profile.builder().id("profile").accountId("account").kycStatus("UNVERIFIED").build();
  when(profiles.findById("profile")).thenReturn(Optional.of(owner));when(requests.findByProfileId("profile")).thenReturn(Optional.empty());
  when(requests.save(any())).thenAnswer(call->{SellerVerification v=call.getArgument(0);v.setId("request");when(requests.findById("request")).thenReturn(Optional.of(v));when(requests.findByProfileId("profile")).thenReturn(Optional.of(v));return v;});
  var service=new SellerVerificationService(requests,profiles);var submission=new VerificationRequest();submission.setProfileId("profile");submission.setIdCardNumber("012345678901");submission.setIdCardFrontUrl("/api/uploads/files/front");submission.setIdCardBackUrl("/api/uploads/files/back");
  assertEquals("PENDING",service.submitVerification(submission).getStatus());assertEquals("PENDING",owner.getKycStatus());
  assertThrows(RuntimeException.class,()->service.submitVerification(submission));
  var decision=new AdminVerificationRequest();decision.setStatus("APPROVED");assertEquals("APPROVED",service.reviewVerification("request",decision).getStatus());assertEquals("VERIFIED",owner.getKycStatus());
  service.reviewVerification("request",decision);verify(requests,times(2)).save(any());
  decision.setStatus("REJECTED");decision.setAdminFeedback("reason");assertThrows(IllegalStateException.class,()->service.reviewVerification("request",decision));
 }
}
