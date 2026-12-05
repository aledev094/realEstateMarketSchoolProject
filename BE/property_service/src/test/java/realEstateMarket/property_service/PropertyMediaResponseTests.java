package realEstateMarket.property_service;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import realEstateMarket.property_service.client.ProfileClient;
import realEstateMarket.property_service.dto.request.CreatePropertyRequest;
import realEstateMarket.property_service.dto.response.UserProfileResponse;
import realEstateMarket.property_service.entity.*;
import realEstateMarket.property_service.repository.*;
import realEstateMarket.property_service.service.*;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class PropertyMediaResponseTests {
    @Test void attachmentMetadataSurvivesCreateAndIndependentDetailRead() {
        var properties = mock(PropertyRepository.class);
        var images = mock(PropertyImageRepository.class);
        var documents = mock(PropertyDocumentRepository.class);
        var uploads = mock(PropertyUploadService.class);
        var profiles = mock(ProfileClient.class);
        var comments = mock(PropertyCommentRepository.class);
        var profile = new UserProfileResponse(); profile.setId("seller"); profile.setKycStatus("VERIFIED");
        when(profiles.getProfileByAccountId("account")).thenReturn(profile);
        List<PropertyImage> savedImages = new ArrayList<>();
        List<PropertyDocument> savedDocuments = new ArrayList<>();
        when(properties.save(any())).thenAnswer(call -> { Property p = call.getArgument(0); p.setId("listing"); when(properties.findById("listing")).thenReturn(Optional.of(p)); return p; });
        when(images.save(any())).thenAnswer(call -> { PropertyImage image = call.getArgument(0); savedImages.add(image); return image; });
        when(documents.save(any())).thenAnswer(call -> { PropertyDocument document = call.getArgument(0); savedDocuments.add(document); return document; });
        when(images.findByPropertyId("listing")).thenReturn(savedImages);
        when(documents.findByPropertyIdOrderByPositionAsc("listing")).thenReturn(savedDocuments);
        when(uploads.upload(any(), eq(false))).thenReturn("https://media.example/one.jpg", "https://media.example/two.jpg");
        when(uploads.upload(any(), eq(true))).thenReturn("https://media.example/deed.pdf");
        var service = new PropertyService(properties, images, uploads, documents, profiles, comments, mock(PlanningZoneService.class));
        var photo = new MockMultipartFile("images", "land.jpg", "image/jpeg", new byte[]{-1,-40,-1});
        var pdf = new MockMultipartFile("documents", "deed.pdf", "application/pdf", "%PDF-1.4\noriginal".getBytes());
        var request = new CreatePropertyRequest(); request.setTitle("Listing with attachments");
        request.setPrice(new java.math.BigDecimal("1000000")); request.setArea(100.0); request.setFrontageWidth(5.0);
        request.setLatitude(16.04); request.setLongitude(108.20);
        request.setPropertyType("Đất thổ cư");request.setPricingMethod("TOTAL");request.setPriceType("FIXED");
        request.setCity("Đà Nẵng");request.setDistrict("Cẩm Lệ");request.setWard("Hòa Xuân");request.setStreet("Đường thử nghiệm");
        service.createProperty(request, List.of(photo, photo), List.of(pdf), "account");
        // Reconstruct the service to represent a fresh request, without frontend/local state.
        var reader = new PropertyService(properties, images, uploads, documents, profiles, comments, mock(PlanningZoneService.class));
        var result = reader.getPropertyDetail("listing");
        assertEquals(16.04, result.getLatitude().doubleValue());
        assertEquals(108.20, result.getLongitude().doubleValue());
        assertEquals(2, result.getImages().size());
        assertTrue(result.getImages().get(0).isThumbnail());
        assertFalse(result.getImages().get(1).isThumbnail());
        assertEquals("https://media.example/two.jpg", result.getImages().get(1).getImageUrl());
        assertEquals("deed.pdf", result.getDocuments().get(0).getName());
        assertEquals("application/pdf", result.getDocuments().get(0).getContentType());
        assertEquals(pdf.getSize(), result.getDocuments().get(0).getSize());
        assertEquals("https://media.example/deed.pdf", result.getDocuments().get(0).getDocumentUrl());
        verify(uploads).validate(List.of(photo, photo), false);
        verify(uploads).validate(List.of(pdf), true);
    }
}
