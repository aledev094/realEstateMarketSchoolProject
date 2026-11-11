package realEstateMarket.demand_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import realEstateMarket.demand_service.entity.DemandProposal;

import java.util.List;

@Repository
public interface DemandProposalRepository extends JpaRepository<DemandProposal, String> {
    List<DemandProposal> findByDemandIdOrderByCreatedAtDesc(String demandId);
    List<DemandProposal> findBySellerProfileIdOrderByCreatedAtDesc(String sellerProfileId);
    Long countByDemandId(String demandId);
    boolean existsByDemandIdAndPropertyId(String demandId, String propertyId);
}
