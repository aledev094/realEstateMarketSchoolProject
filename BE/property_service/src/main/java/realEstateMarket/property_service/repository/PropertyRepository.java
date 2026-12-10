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
import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;

@Repository
public interface PropertyRepository extends JpaRepository<Property, String>, JpaSpecificationExecutor<Property> {
    List<Property> findByProfileIdOrderByCreatedAtDesc(String profileId);
    List<Property> findByProfileIdAndStatusInOrderByCreatedAtDesc(String profileId, Collection<String> statuses);
    Page<Property> findByStatus(String status, Pageable pageable);
    @Query("SELECT p FROM Property p WHERE p.status = 'AVAILABLE' AND (p.expiresAt IS NULL OR p.expiresAt > :now)")
    Page<Property> findPublicAvailable(@Param("now") LocalDateTime now, Pageable pageable);
    // Only the columns needed by a public marketplace card.
    interface PublicCard {
        String getId();
        String getProfileId();
        String getTitle();
        String getPropertyType();
        String getPricingMethod();
        BigDecimal getPrice();
        Double getArea();
        Double getFrontageWidth();
        String getCity();
        String getDistrict();
        String getWard();
        String getStreet();
        String getStatus();
        LocalDateTime getPriorityUntil();
    }

    @Query(value = """
        SELECT p.id AS id, p.profileId AS profileId, p.title AS title,
               p.propertyType AS propertyType, p.pricingMethod AS pricingMethod,
               p.price AS price, p.area AS area, p.frontageWidth AS frontageWidth,
               p.city AS city, p.district AS district, p.ward AS ward, p.street AS street,
               p.status AS status, p.priorityUntil AS priorityUntil
        FROM Property p
        WHERE p.status = 'AVAILABLE' AND (p.expiresAt IS NULL OR p.expiresAt > :now)
        ORDER BY p.priorityUntil DESC, p.createdAt DESC, p.id ASC
        """, countQuery = "SELECT COUNT(p) FROM Property p WHERE p.status = 'AVAILABLE' AND (p.expiresAt IS NULL OR p.expiresAt > :now)")
    Page<PublicCard> findPublicCards(@Param("now") LocalDateTime now, Pageable pageable);

    @Query("SELECT COUNT(p) FROM Property p WHERE p.status = 'AVAILABLE' AND (p.expiresAt IS NULL OR p.expiresAt > :now)")
    long countPublicAvailable(@Param("now") LocalDateTime now);

    long countByProfileIdAndStatusIn(String profileId, Collection<String> statuses);
}
