package realEstateMarket.profile_service.dto.request;

import lombok.Data;

@Data
public class ReviewRequest {
    private String reviewerProfileId;
    private String targetProfileId;
    private String propertyId;
    private Integer rating;
    private String comment;
}