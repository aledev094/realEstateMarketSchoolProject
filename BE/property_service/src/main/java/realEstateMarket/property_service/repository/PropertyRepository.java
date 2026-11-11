package realEstateMarket.property_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;
import realEstateMarket.property_service.entity.Property;

@Repository
public interface PropertyRepository extends JpaRepository<Property, String>, JpaSpecificationExecutor<Property> {
    java.util.List<Property> findByProfileIdOrderByCreatedAtDesc(String profileId);
    java.util.List<Property> findByProfileIdAndStatusInOrderByCreatedAtDesc(String profileId, java.util.Collection<String> statuses);
}