package realEstateMarket.property_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import realEstateMarket.property_service.entity.PropertyDocument;
import java.util.List;

public interface PropertyDocumentRepository extends JpaRepository<PropertyDocument, String> {
    List<PropertyDocument> findByPropertyIdOrderByPositionAsc(String propertyId);
}
