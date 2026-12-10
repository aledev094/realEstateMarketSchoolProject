package realEstateMarket.property_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;
import realEstateMarket.property_service.entity.PropertyImage;

import java.util.List;

@Repository
public interface PropertyImageRepository extends JpaRepository<PropertyImage, String> {
    List<PropertyImage> findByPropertyId(String propertyId);

    @Query("SELECT i.imageUrl FROM PropertyImage i WHERE i.propertyId = :propertyId ORDER BY i.isThumbnail DESC, i.createdAt ASC, i.id ASC")
    List<String> findCardImageUrls(@Param("propertyId") String propertyId, Pageable pageable);
}