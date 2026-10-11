package realEstateMarket.property_service.dto.request;

import lombok.Data;
import jakarta.validation.constraints.NotBlank;

@Data
public class CommentRequest {
    @NotBlank(message = "Nội dung không được để trống")
    private String content;
    private Integer rating; // Số sao đánh giá (tùy chọn)
}