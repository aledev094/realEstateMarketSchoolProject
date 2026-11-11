package realEstateMarket.demand_service.specification;

import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import realEstateMarket.demand_service.entity.Demand;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class DemandSpecification {

    public static Specification<Demand> filterDemands(
            String keyword,
            String city,
            String district,
            String ward,
            String propertyType,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Double minArea,
            Double maxArea,
            String status) {

        return (root, query, criteriaBuilder) -> {
            List<Predicate> predicates = new ArrayList<>();

            // 1. Lọc theo từ khóa (tìm kiếm trong title hoặc description)
            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase() + "%";
                Predicate titleMatch = criteriaBuilder.like(criteriaBuilder.lower(root.get("title")), pattern);
                Predicate descMatch = criteriaBuilder.like(criteriaBuilder.lower(root.get("description")), pattern);
                predicates.add(criteriaBuilder.or(titleMatch, descMatch));
            }

            // 2. Lọc theo Tỉnh / Thành phố
            if (city != null && !city.isBlank()) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("desiredCity")),
                        "%" + city.trim().toLowerCase() + "%"
                ));
            }

            // 3. Lọc theo Quận / Huyện
            if (district != null && !district.isBlank()) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("desiredDistrict")),
                        "%" + district.trim().toLowerCase() + "%"
                ));
            }

            // 4. Lọc theo Phường / Xã
            if (ward != null && !ward.isBlank()) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("desiredWard")),
                        "%" + ward.trim().toLowerCase() + "%"
                ));
            }

            // 5. Lọc theo Loại Bất Động Sản (Đất thổ cư, Nhà phố, v.v.)
            if (propertyType != null && !propertyType.isBlank()) {
                predicates.add(criteriaBuilder.equal(
                        criteriaBuilder.lower(root.get("desiredPropertyType")),
                        propertyType.trim().toLowerCase()
                ));
            }

            // 6. Lọc theo Khoảng Giá kỳ vọng
            if (minPrice != null) {
                // maxPrice của bài tìm kiếm phải >= minPrice tìm kiếm
                predicates.add(criteriaBuilder.greaterThanOrEqualTo(root.get("maxPrice"), minPrice));
            }
            if (maxPrice != null) {
                // minPrice hoặc maxPrice của bài tìm kiếm <= maxPrice tìm kiếm
                predicates.add(criteriaBuilder.lessThanOrEqualTo(root.get("minPrice"), maxPrice));
            }

            // 7. Lọc theo Diện Tích kỳ vọng
            if (minArea != null) {
                predicates.add(criteriaBuilder.greaterThanOrEqualTo(root.get("maxArea"), minArea));
            }
            if (maxArea != null) {
                predicates.add(criteriaBuilder.lessThanOrEqualTo(root.get("minArea"), maxArea));
            }

            // 8. Trạng thái (mặc định nếu null là ACTIVE)
            if (status != null && !status.isBlank()) {
                predicates.add(criteriaBuilder.equal(root.get("status"), status.trim().toUpperCase()));
            }

            return criteriaBuilder.and(predicates.toArray(new Predicate[0]));
        };
    }
}
