package realEstateMarket.property_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import realEstateMarket.property_service.entity.PropertyComment;
import java.util.List;

@Repository
public interface PropertyCommentRepository extends JpaRepository<PropertyComment, String> {
    // Lấy danh sách bình luận của 1 bài đăng, sắp xếp mới nhất lên đầu
    List<PropertyComment> findByPropertyIdOrderByCreatedAtDesc(String propertyId);
}