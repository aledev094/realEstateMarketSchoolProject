package realEstateMarket.property_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import realEstateMarket.property_service.entity.PlanningZone;
import java.util.List;

public interface PlanningZoneRepository extends JpaRepository<PlanningZone, String> {
    List<PlanningZone> findByActiveTrue();
}