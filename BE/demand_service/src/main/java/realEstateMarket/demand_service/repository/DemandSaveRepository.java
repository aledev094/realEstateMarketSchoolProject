package realEstateMarket.demand_service.repository;
import org.springframework.data.jpa.repository.JpaRepository;
import realEstateMarket.demand_service.entity.DemandSave;
import java.util.Optional;
public interface DemandSaveRepository extends JpaRepository<DemandSave,String> {
 Optional<DemandSave> findByAccountIdAndDemandId(String accountId,String demandId);
}
