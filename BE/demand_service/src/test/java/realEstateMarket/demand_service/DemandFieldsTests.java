package realEstateMarket.demand_service;
import org.junit.jupiter.api.Test;
import realEstateMarket.demand_service.service.DemandService;
import realEstateMarket.demand_service.repository.*;
import realEstateMarket.demand_service.client.ProfileClient;
import realEstateMarket.demand_service.entity.Demand;
import realEstateMarket.demand_service.dto.request.*;
import realEstateMarket.demand_service.dto.response.UserProfileResponse;
import java.math.BigDecimal;
import java.util.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;
import static org.junit.jupiter.api.Assertions.*;
class DemandFieldsTests {
 @Test void fieldsSurviveIndependentDetailReadAndUpdate() {
  var demands=mock(DemandRepository.class);var proposals=mock(DemandProposalRepository.class);var profiles=mock(ProfileClient.class);
  var owner=new UserProfileResponse();owner.setId("profile-owner");owner.setAccountId("account-owner");owner.setFullName("Owner");
  when(profiles.getProfileByAccountId("account-owner")).thenReturn(owner);when(profiles.getProfileById("profile-owner")).thenReturn(owner);
  when(demands.save(any())).thenAnswer(call->{Demand entity=call.getArgument(0);entity.setId("saved-demand");when(demands.findById("saved-demand")).thenReturn(Optional.of(entity));return entity;});
  var service=new DemandService(demands,proposals,profiles);var request=new CreateDemandRequest();request.setTitle("Find land");request.setDescription("Build a home");request.setDesiredPropertyType("Land");request.setDesiredCity("City");request.setMaxPrice(new BigDecimal("2000000000"));request.setMinArea(100d);request.setMaxArea(150d);request.setPurchasePurpose("Home");request.setPurchaseTimeframe("1-3 months");request.setLegalRequirement("Separate title");request.setMinFrontage(5d);request.setRoadAccess("Car access");request.setLocationNote("Near park");request.setPriorityCriteria("First criterion\nSecond criterion");
  service.createDemand(request,"account-owner",null);
  var reader=new DemandService(demands,proposals,profiles);var result=reader.getDemandById("saved-demand");
  assertEquals("account-owner",result.getPosterAccountId());assertEquals("profile-owner",result.getProfileId());assertNull(result.getMinPrice());assertEquals(new BigDecimal("2000000000"),result.getMaxPrice());assertEquals("Home",result.getPurchasePurpose());assertEquals("1-3 months",result.getPurchaseTimeframe());assertEquals("Separate title",result.getLegalRequirement());assertEquals(5d,result.getMinFrontage());assertEquals("Car access",result.getRoadAccess());assertEquals("Near park",result.getLocationNote());assertEquals("First criterion\nSecond criterion",result.getPriorityCriteria());
  var update=new UpdateDemandRequest();update.setMinFrontage(6d);update.setPriorityCriteria("Updated criterion");var updated=reader.updateDemand("saved-demand",update,"account-owner",null);assertEquals(6d,updated.getMinFrontage());assertEquals("Updated criterion",updated.getPriorityCriteria());
 }
 @Test void rejectsInvertedAreaAndDoesNotPersist() {
  var repository=mock(DemandRepository.class);var profiles=mock(ProfileClient.class);var owner=new UserProfileResponse();owner.setId("profile");when(profiles.getProfileByAccountId("account")).thenReturn(owner);
  var service=new DemandService(repository,mock(DemandProposalRepository.class),profiles);var request=new CreateDemandRequest();request.setMinArea(150d);request.setMaxArea(100d);
  assertThrows(IllegalArgumentException.class,()->service.createDemand(request,"account",null));verify(repository,never()).save(any());
 }
}
