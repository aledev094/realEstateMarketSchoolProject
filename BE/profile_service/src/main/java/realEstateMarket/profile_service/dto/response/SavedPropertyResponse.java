package realEstateMarket.profile_service.dto.response;

import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Builder
public class SavedPropertyResponse {
    private String id;
    private String profileId;
    private String propertyId;
    private LocalDateTime createdAt;
}

