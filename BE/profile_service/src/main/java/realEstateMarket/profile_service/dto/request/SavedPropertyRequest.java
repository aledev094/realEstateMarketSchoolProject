package realEstateMarket.profile_service.dto.request;

import lombok.Data;

@Data
public class SavedPropertyRequest {
    private String profileId;
    private String propertyId;
}