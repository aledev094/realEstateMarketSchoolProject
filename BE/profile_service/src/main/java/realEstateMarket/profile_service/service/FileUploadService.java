package realEstateMarket.profile_service.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FileUploadService {

    private final Cloudinary cloudinary;

    public String uploadImage(MultipartFile file) throws IOException {
        // Tạo một cái tên ngẫu nhiên cho file để không bị trùng lặp
        String publicId = UUID.randomUUID().toString();

        // Đẩy file lên Cloudinary
        Map uploadResult = cloudinary.uploader().upload(file.getBytes(),
                ObjectUtils.asMap("public_id", publicId));

        // Rút trích và trả về đường link an toàn (HTTPS) của ảnh
        return uploadResult.get("secure_url").toString();
    }
}