package realEstateMarket.property_service;

import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import realEstateMarket.property_service.client.*;
import realEstateMarket.property_service.controller.PropertyController;
import realEstateMarket.property_service.dto.request.UpdatePropertyRequest;
import realEstateMarket.property_service.dto.response.UserProfileResponse;
import realEstateMarket.property_service.entity.Property;
import realEstateMarket.property_service.repository.*;
import realEstateMarket.property_service.service.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

class PropertyEditAccessTests {
    @Test void onlyAdminCanModerateAndReasonIsForwarded() {
        var service = mock(PropertyService.class);
        var sessions = mock(AccountSessionClient.class);
        var controller = new PropertyController(service, sessions);
        doThrow(new ResponseStatusException(HttpStatus.FORBIDDEN)).when(sessions).requireAdmin("Bearer buyer");
        assertThrows(ResponseStatusException.class, () -> controller.moderateProperty("listing", "HIDDEN", "Bearer buyer", java.util.Map.of("reason","Violation")));
        verifyNoInteractions(service);
        controller.moderateProperty("listing", "HIDDEN", "Bearer admin", java.util.Map.of("reason","Violation"));
        verify(service).moderateProperty("listing", "HIDDEN", "Violation");
        assertEquals(HttpStatus.BAD_REQUEST, controller.moderateProperty("listing", "REMOVED", "Bearer admin", java.util.Map.of()).getStatusCode());
    }

    @Test void updateUsesAccountFromValidatedSession() {
        var builder = RestClient.builder();
        var server = MockRestServiceServer.bindTo(builder).build();
        var sessions = new AccountSessionClient(builder, "http://identity");
        server.expect(requestTo("http://identity/api/auth/session"))
                .andExpect(header("Authorization", "Bearer signed-token"))
                .andRespond(withSuccess("{\"id\":\"real-account\"}", MediaType.APPLICATION_JSON));
        var service = mock(PropertyService.class);
        var request = new UpdatePropertyRequest();
        new PropertyController(service, sessions).updateProperty("listing", request, "Bearer signed-token");
        verify(service).updateProperty("listing", request, "real-account");
        server.verify();
    }

    @Test void missingExpiredOrInvalidSessionsCannotReachUpdate() {
        var builder = RestClient.builder();
        var server = MockRestServiceServer.bindTo(builder).build();
        var sessions = new AccountSessionClient(builder, "http://identity");
        var service = mock(PropertyService.class);
        var controller = new PropertyController(service, sessions);
        for (String token : new String[]{null, "", "Bearer ", "fake-account"}) {
            var error = assertThrows(ResponseStatusException.class,
                    () -> controller.updateProperty("listing", new UpdatePropertyRequest(), token));
            assertEquals(HttpStatus.UNAUTHORIZED, error.getStatusCode());
        }
        server.expect(requestTo("http://identity/api/auth/session"))
                .andRespond(withStatus(HttpStatus.UNAUTHORIZED));
        assertThrows(ResponseStatusException.class,
                () -> controller.updateProperty("listing", new UpdatePropertyRequest(), "Bearer expired"));
        verifyNoInteractions(service);
        server.verify();
    }

    @Test void anotherAccountCannotChangeListingAndOwnerCan() {
        var properties = mock(PropertyRepository.class);
        var images = mock(PropertyImageRepository.class);
        var documents = mock(PropertyDocumentRepository.class);
        var profiles = mock(ProfileClient.class);
        var property = Property.builder().id("listing").profileId("owner-profile").title("Original").build();
        when(properties.findById("listing")).thenReturn(Optional.of(property));
        var stranger = new UserProfileResponse(); stranger.setId("other-profile");
        when(profiles.getProfileByAccountId("other")).thenReturn(stranger);
        var service = new PropertyService(properties, images, mock(PropertyUploadService.class), documents,
                profiles, mock(PropertyCommentRepository.class), mock(PlanningZoneService.class));
        var update = new UpdatePropertyRequest(); update.setTitle("Updated");
        var error = assertThrows(ResponseStatusException.class, () -> service.updateProperty("listing", update, "other"));
        assertEquals(HttpStatus.FORBIDDEN, error.getStatusCode());
        assertEquals("Original", property.getTitle());
        verify(properties, never()).save(any());

        var owner = new UserProfileResponse(); owner.setId("owner-profile");
        when(profiles.getProfileByAccountId("owner")).thenReturn(owner);
        when(properties.save(property)).thenReturn(property);
        when(images.findByPropertyId("listing")).thenReturn(List.of());
        when(documents.findByPropertyIdOrderByPositionAsc("listing")).thenReturn(List.of());
        assertEquals("Updated", service.updateProperty("listing", update, "owner").getTitle());
        verify(properties).save(property);
    }
}
