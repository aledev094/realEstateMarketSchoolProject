package realEstateMarket.property_service;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import realEstateMarket.property_service.client.ProfileClient;
import realEstateMarket.property_service.dto.request.UpdatePropertyRequest;
import realEstateMarket.property_service.dto.response.UserProfileResponse;
import realEstateMarket.property_service.entity.Property;
import realEstateMarket.property_service.repository.*;
import realEstateMarket.property_service.service.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
class PropertyCoordinatesTest {
 @Test void ownerCanBackfillButNotChangeVerifiedPin(){
  var repo=mock(PropertyRepository.class);var images=mock(PropertyImageRepository.class);var docs=mock(PropertyDocumentRepository.class);var profiles=mock(ProfileClient.class);
  var profile=new UserProfileResponse();profile.setId("seller");when(profiles.getProfileByAccountId("account")).thenReturn(profile);
  var p=Property.builder().id("listing").profileId("seller").isVerifiedByAdmin(true).build();
  when(repo.findById("listing")).thenReturn(Optional.of(p));when(repo.save(p)).thenReturn(p);
  when(images.findByPropertyId("listing")).thenReturn(List.of());when(docs.findByPropertyIdOrderByPositionAsc("listing")).thenReturn(List.of());
  var service=new PropertyService(repo,images,mock(PropertyUploadService.class),docs,profiles,mock(PropertyCommentRepository.class),mock(PlanningZoneService.class));
  var bad=new UpdatePropertyRequest();bad.setLatitude(91.0);bad.setLongitude(108.0);
  assertThrows(IllegalArgumentException.class,()->service.updateProperty("listing",bad,"account"));
  var good=new UpdatePropertyRequest();good.setLatitude(16.0);good.setLongitude(108.0);
  var res=service.updateProperty("listing",good,"account");assertEquals(16.0,res.getLatitude().doubleValue());
  good.setLatitude(17.0);assertThrows(IllegalArgumentException.class,()->service.updateProperty("listing",good,"account"));
 }
}
