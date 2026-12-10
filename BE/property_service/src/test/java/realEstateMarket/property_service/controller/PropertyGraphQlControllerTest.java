package realEstateMarket.property_service.controller;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import realEstateMarket.property_service.dto.response.PropertyResponse;
import realEstateMarket.property_service.entity.Property;
import realEstateMarket.property_service.repository.PropertyRepository;
import realEstateMarket.property_service.repository.PropertyImageRepository;
import realEstateMarket.property_service.service.PropertyService;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class PropertyGraphQlControllerTest {
    private final PropertyService service = mock(PropertyService.class);
    private final PropertyRepository repo = mock(PropertyRepository.class);
    private final PropertyImageRepository images = mock(PropertyImageRepository.class);
    private final PropertyGraphQlController controller = new PropertyGraphQlController(service, repo, images);

    @Test void listUsesOnlyCardProjectionAndOneImageUrl() {
        var p = mock(PropertyRepository.PublicCard.class);
        when(p.getId()).thenReturn("listing");
        when(p.getPrice()).thenReturn(new BigDecimal("1234567890.25"));
        when(repo.findPublicCards(any(LocalDateTime.class), eq(PageRequest.of(0, 6))))
                .thenReturn(new PageImpl<>(List.of(p)));
        when(images.findCardImageUrls("listing", PageRequest.of(0, 1)))
                .thenReturn(List.of("pictures/properties/property-1.png"));
        var result = controller.properties(0, 6);
        assertEquals(1, result.get("totalElements"));
        var row = (java.util.Map<?,?>) ((java.util.List<?>) result.get("content")).get(0);
        assertEquals("1234567890.25", row.get("price"));
        assertEquals("pictures/properties/property-1.png", row.get("thumbnailUrl"));
        for (String field : List.of("documents", "moderationReason", "description", "latitude",
                "longitude", "priceType", "images")) {
            assertFalse(row.containsKey(field));
        }
        assertEquals(15, row.size());
        verifyNoInteractions(service);
        verify(images).findCardImageUrls("listing", PageRequest.of(0, 1));
        verifyNoMoreInteractions(images);
    }

    @Test void missingImageIsAllowed() {
        var p = mock(PropertyRepository.PublicCard.class);
        when(p.getId()).thenReturn("listing");
        when(repo.findPublicCards(any(LocalDateTime.class), eq(PageRequest.of(0, 6))))
                .thenReturn(new PageImpl<>(List.of(p)));
        when(images.findCardImageUrls("listing", PageRequest.of(0, 1))).thenReturn(List.of());
        var result = controller.properties(0, 6);
        var row = (java.util.Map<?,?>) ((java.util.List<?>) result.get("content")).get(0);
        assertNull(row.get("thumbnailUrl"));
        verifyNoInteractions(service);
    }

    @Test void countDoesNotLoadListingsOrImages() {
        when(repo.countPublicAvailable(any(LocalDateTime.class))).thenReturn(4L);
        assertEquals(4, controller.propertyCount());
        verify(repo).countPublicAvailable(any(LocalDateTime.class));
        verifyNoMoreInteractions(repo);
        verifyNoInteractions(images, service);
    }

    @Test void hiddenAndExpiredAreNotExposed() {
        when(repo.findById("hidden")).thenReturn(Optional.of(Property.builder().status("HIDDEN").build()));
        when(repo.findById("expired")).thenReturn(Optional.of(Property.builder().status("AVAILABLE")
                .expiresAt(LocalDateTime.now().minusDays(1)).build()));
        assertNull(controller.property("hidden"));
        assertNull(controller.property("expired"));
        verifyNoInteractions(service);
    }

    @Test void visiblePropertyCanBeRead() {
        when(repo.findById("listing")).thenReturn(Optional.of(Property.builder().status("AVAILABLE").build()));
        when(service.getPropertyDetail("listing")).thenReturn(PropertyResponse.builder().id("listing").status("AVAILABLE").build());
        assertEquals("listing", controller.property("listing").get("id"));
    }

    @Test void paginationLimitsAreEnforced() {
        assertThrows(IllegalArgumentException.class, () -> controller.properties(0, 100));
        assertThrows(IllegalArgumentException.class, () -> controller.properties(-1, 6));
        verifyNoInteractions(service);
    }
}
