package realEstateMarket.property_service.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;
import realEstateMarket.property_service.entity.Property;

import java.util.Collection;
import java.util.List;

@Repository
public interface PropertyRepository extends JpaRepository<Property, String>, JpaSpecificationExecutor<Property> {
    List<Property> findByProfileIdOrderByCreatedAtDesc(String profileId);
    List<Property> findByProfileIdAndStatusInOrderByCreatedAtDesc(String profileId, Collection<String> statuses);
    Page<Property> findByStatus(String status, Pageable pageable);
    long countByProfileIdAndStatusIn(String profileId, Collection<String> statuses);
}
