package realEstateMarket.property_service.specification;

import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import realEstateMarket.property_service.entity.Property;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class PropertySpecification {

    public static Specification<Property> filterProperties(
            String city, String district, String ward, String propertyType,
            BigDecimal minPrice, BigDecimal maxPrice,
            Double minArea, Double maxArea, String status) {

        return (root, query, criteriaBuilder) -> {
            List<Predicate> predicates = new ArrayList<>();

            // Lọc theo Vị trí
            if (city != null && !city.isBlank()) {
                predicates.add(criteriaBuilder.equal(root.get("city"), city));
            }
            if (district != null && !district.isBlank()) {
                predicates.add(criteriaBuilder.equal(root.get("district"), district));
            }
            if (ward != null && !ward.isBlank()) {
                predicates.add(criteriaBuilder.equal(root.get("ward"), ward));
            }

            // Lọc theo Loại Bất Động Sản
            if (propertyType != null && !propertyType.isBlank()) {
                predicates.add(criteriaBuilder.equal(root.get("propertyType"), propertyType));
            }

            // Lọc theo Trạng thái (Ví dụ chỉ hiện tin "AVAILABLE" đã duyệt)
            if (status != null && !status.isBlank()) {
                predicates.add(criteriaBuilder.equal(root.get("status"), status));
            }

            // Lọc theo Khoảng Giá (Lớn hơn/Bằng minPrice và Nhỏ hơn/Bằng maxPrice)
            if (minPrice != null) {
                predicates.add(criteriaBuilder.greaterThanOrEqualTo(root.get("price"), minPrice));
            }
            if (maxPrice != null) {
                predicates.add(criteriaBuilder.lessThanOrEqualTo(root.get("price"), maxPrice));
            }

            // Lọc theo Khoảng Diện Tích
            if (minArea != null) {
                predicates.add(criteriaBuilder.greaterThanOrEqualTo(root.get("area"), minArea));
            }
            if (maxArea != null) {
                predicates.add(criteriaBuilder.lessThanOrEqualTo(root.get("area"), maxArea));
            }

            // Ghép tất cả điều kiện bằng phép AND
            return criteriaBuilder.and(predicates.toArray(new Predicate[0]));
        };
    }
}