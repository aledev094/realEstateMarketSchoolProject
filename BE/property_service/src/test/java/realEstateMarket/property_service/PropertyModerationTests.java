package realEstateMarket.property_service;

import org.junit.jupiter.api.Test;
import realEstateMarket.property_service.client.ProfileClient;
import realEstateMarket.property_service.entity.Property;
import realEstateMarket.property_service.repository.*;
import realEstateMarket.property_service.service.*;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class PropertyModerationTests {
    @Test void rejectionPersistsAndRepeatedRequestDoesNotWriteAgain() {
        var repository = mock(PropertyRepository.class);
        var images = mock(PropertyImageRepository.class);
        var documents = mock(PropertyDocumentRepository.class);
        var property = Property.builder().id("listing").status("PENDING").isVerifiedByAdmin(false).build();
        when(repository.findById("listing")).thenReturn(Optional.of(property));
        when(images.findByPropertyId("listing")).thenReturn(List.of());
        when(documents.findByPropertyIdOrderByPositionAsc("listing")).thenReturn(List.of());
        var service = new PropertyService(repository, images, mock(PropertyUploadService.class), documents,
                mock(ProfileClient.class), mock(PropertyCommentRepository.class), mock(PlanningZoneService.class));
        assertEquals("REJECTED", service.moderateProperty("listing", "REJECTED").getStatus());
        assertEquals("REJECTED", service.moderateProperty("listing", "REJECTED").getStatus());
        verify(repository, times(1)).save(property);
        assertThrows(IllegalStateException.class, () -> service.moderateProperty("listing", "AVAILABLE"));
        assertThrows(IllegalArgumentException.class, () -> service.moderateProperty("listing", "UNKNOWN"));
    }
}
