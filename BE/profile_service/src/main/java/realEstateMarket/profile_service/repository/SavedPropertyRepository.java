package realEstateMarket.profile_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import realEstateMarket.profile_service.entity.SavedProperty;

import java.util.List;

@Repository
public interface SavedPropertyRepository extends JpaRepository<SavedProperty, String> {
    List<SavedProperty> findByProfileId(String profileId);

    boolean existsByProfileIdAndPropertyId(String profileId, String propertyId);

    @Transactional
    void deleteByProfileIdAndPropertyId(String profileId, String propertyId);
}