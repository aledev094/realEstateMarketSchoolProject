package realEstateMarket.demand_service.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DemandProposalResponse {
    private String id;
    private String demandId;
    private String sellerProfileId;
    private String sellerName;
    private String sellerPhoneNumber;
    private String propertyId;
    private String note;
    private String status; // PENDING, ACCEPTED, REJECTED
    private LocalDateTime createdAt;
}
