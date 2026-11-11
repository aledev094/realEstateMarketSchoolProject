package realEstateMarket.property_service;

import com.cloudinary.Cloudinary;
import com.cloudinary.Uploader;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.multipart.MultipartFile;
import realEstateMarket.property_service.service.PropertyUploadService;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class PropertyUploadServiceTests {
    final Cloudinary cloud = mock(Cloudinary.class);
    final PropertyUploadService service = new PropertyUploadService(cloud);

    @Test void acceptsPdfDocumentsButNotAsPropertyPhotos() {
        var pdf = new MockMultipartFile("documents", "sổ đất.pdf", "application/pdf", "%PDF-1.4\nexample".getBytes());
        assertDoesNotThrow(() -> service.validate(List.of(pdf), true));
        assertThrows(IllegalArgumentException.class, () -> service.validate(List.of(pdf), false));
    }

    @Test void rejectsSpoofedTypesEmptyFilesOversizeAndExcessCount() {
        var spoofed = new MockMultipartFile("images", "image.png", "image/png", "<script>alert(1)</script>".getBytes());
        assertThrows(IllegalArgumentException.class, () -> service.validate(List.of(spoofed), false));
        var empty = new MockMultipartFile("images", "image.jpg", "image/jpeg", new byte[0]);
        assertThrows(IllegalArgumentException.class, () -> service.validate(List.of(empty), false));
        MultipartFile large = mock(MultipartFile.class);
        when(large.getContentType()).thenReturn("image/png"); when(large.getSize()).thenReturn(10L*1024*1024+1);
        assertThrows(IllegalArgumentException.class, () -> service.validate(List.of(large), false));
        assertThrows(IllegalArgumentException.class, () -> service.validate(Collections.nCopies(9, empty), true));
        verifyNoInteractions(cloud);
    }

    @Test void sendsOriginalBytesAndUsesSharedHttpsUrl() throws Exception {
        Uploader uploader = mock(Uploader.class);
        when(cloud.uploader()).thenReturn(uploader);
        when(uploader.upload(any(byte[].class), anyMap())).thenReturn(Map.of("secure_url", "https://media.example/document.pdf"));
        byte[] bytes = "%PDF-1.4\noriginal contents".getBytes();
        var pdf = new MockMultipartFile("documents", "../sổ đất.pdf", "application/pdf", bytes);
        assertEquals("https://media.example/document.pdf", service.upload(pdf, true));
        verify(uploader).upload(eq(bytes), argThat(options -> "raw".equals(options.get("resource_type"))));
        assertEquals("sổ đất.pdf", PropertyUploadService.filename(pdf));
    }
}
