package realEstateMarket.property_service.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import realEstateMarket.property_service.entity.Property;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

@Repository
public interface PropertyRepository extends JpaRepository<Property, String>, JpaSpecificationExecutor<Property> {
    List<Property> findByProfileIdOrderByCreatedAtDesc(String profileId);
    List<Property> findByProfileIdAndStatusInOrderByCreatedAtDesc(String profileId, Collection<String> statuses);
    Page<Property> findByStatus(String status, Pageable pageable);
    @Query("SELECT p FROM Property p WHERE p.status = 'AVAILABLE' AND (p.expiresAt IS NULL OR p.expiresAt > :now)")
    Page<Property> findPublicAvailable(@Param("now") LocalDateTime now, Pageable pageable);
    long countByProfileIdAndStatusIn(String profileId, Collection<String> statuses);
}
