package realEstateMarket.demand_service.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;
import realEstateMarket.demand_service.entity.Demand;

@Repository
public interface DemandRepository extends JpaRepository<Demand, String>, JpaSpecificationExecutor<Demand> {
    Page<Demand> findByProfileIdOrderByCreatedAtDesc(String profileId, Pageable pageable);
}
