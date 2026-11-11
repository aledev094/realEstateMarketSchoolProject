package realEstateMarket.property_service.service;

import com.cloudinary.Cloudinary;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PropertyUploadService {
    private static final long MAX_BYTES = 10L * 1024 * 1024;
    private static final Set<String> IMAGES = Set.of("image/jpeg", "image/png", "image/webp");
    private final Cloudinary cloudinary;

    public void validate(List<MultipartFile> files, boolean documents) {
        if (files == null) return;
        if (files.size() > 8) throw new IllegalArgumentException("Tối đa 8 ảnh và 8 tài liệu cho mỗi bài đăng.");
        for (MultipartFile file : files) {
            String type = file.getContentType();
            if (type == null || (!IMAGES.contains(type) && !(documents && "application/pdf".equals(type))))
                throw new IllegalArgumentException("Chỉ hỗ trợ JPG, PNG, WEBP và PDF cho tài liệu.");
            if (file.isEmpty() || file.getSize() > MAX_BYTES)
                throw new IllegalArgumentException("Mỗi tệp phải có dung lượng từ 1 byte đến 10 MB.");
            try (var input = file.getInputStream()) {
                byte[] bytes = input.readNBytes(12);
                String signature = new String(bytes, StandardCharsets.ISO_8859_1);
                boolean valid = switch (type) {
                    case "application/pdf" -> signature.startsWith("%PDF-");
                    case "image/jpeg" -> bytes.length >= 3 && bytes[0] == (byte) 0xff && bytes[1] == (byte) 0xd8 && bytes[2] == (byte) 0xff;
                    case "image/png" -> signature.startsWith("\u0089PNG\r\n\u001a\n");
                    case "image/webp" -> signature.startsWith("RIFF") && signature.length() >= 12 && signature.substring(8, 12).equals("WEBP");
                    default -> false;
                };
                if (!valid) throw new IllegalArgumentException("Nội dung tệp không đúng định dạng: " + filename(file));
            } catch (IOException e) { throw new IllegalArgumentException("Không đọc được tệp tải lên.", e); }
        }
    }

    public String upload(MultipartFile file, boolean document) {
        String resourceType = document ? "raw" : "image";
        String extension = switch (file.getContentType()) {
            case "application/pdf" -> ".pdf";
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> ".jpg";
        };
        String publicId = "landvista/" + UUID.randomUUID() + (document ? extension : "");
        try {
            Map result = cloudinary.uploader().upload(file.getBytes(), Map.of("resource_type", resourceType, "public_id", publicId));
            // Database rollback must not leave successfully uploaded files orphaned.
            if (TransactionSynchronizationManager.isSynchronizationActive()) {
                TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                    @Override public void afterCompletion(int status) {
                        if (status == STATUS_COMMITTED) return;
                        try { cloudinary.uploader().destroy(publicId, Map.of("resource_type", resourceType)); }
                        catch (IOException ignored) { /* Preserve the original transaction failure. */ }
                    }
                });
            }
            Object url = result.get("secure_url");
            if (url == null) throw new IllegalStateException("Dịch vụ lưu tệp chưa trả về đường dẫn hợp lệ.");
            return url.toString();
        } catch (IOException e) { throw new IllegalStateException("Không tải được tệp lên máy chủ. Vui lòng thử lại.", e); }
    }

    public static String filename(MultipartFile file) {
        String name = file.getOriginalFilename();
        if (name == null || name.isBlank()) return "tai-lieu";
        name = name.replace('\\', '/');
        name = name.substring(name.lastIndexOf('/') + 1).replaceAll("[\\p{Cntrl}]", "");
        return name.substring(0, Math.min(name.length(), 255));
    }
}
