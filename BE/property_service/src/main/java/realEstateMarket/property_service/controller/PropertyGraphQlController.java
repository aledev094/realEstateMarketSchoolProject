package realEstateMarket.property_service.controller;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import graphql.analysis.MaxQueryComplexityInstrumentation;
import graphql.analysis.MaxQueryDepthInstrumentation;
import graphql.execution.instrumentation.ChainedInstrumentation;
import graphql.execution.instrumentation.Instrumentation;
import org.springframework.context.annotation.Bean;
import org.springframework.data.domain.PageRequest;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.stereotype.Controller;
import realEstateMarket.property_service.dto.response.PropertyResponse;
import realEstateMarket.property_service.repository.PropertyRepository;
import realEstateMarket.property_service.repository.PropertyImageRepository;
import realEstateMarket.property_service.service.PropertyService;

@Controller
public class PropertyGraphQlController {
    private final PropertyService service;
    private final PropertyRepository repository;

    private final PropertyImageRepository images;

    public PropertyGraphQlController(PropertyService service, PropertyRepository repository, PropertyImageRepository images) {
        this.service = service;
        this.repository = repository;
        this.images = images;
    }

    @Bean
    Instrumentation publicQueryLimits() {
        return new ChainedInstrumentation(List.of(
                new MaxQueryDepthInstrumentation(6),
                new MaxQueryComplexityInstrumentation(150)));
    }

    @QueryMapping
    public Map<String, Object> properties(@Argument("page") int page, @Argument("size") int size) {
        if (page < 0 || page > 10000 || size < 1 || size > 30) {
            throw new IllegalArgumentException("Invalid page or size (1-30)");
        }
        var result = repository.findPublicCards(LocalDateTime.now(), PageRequest.of(page, size));
        return Map.of("content", result.getContent().stream().map(this::cardFields).toList(),
                "totalElements", Math.toIntExact(result.getTotalElements()), "totalPages", result.getTotalPages());
    }

    @QueryMapping
    public int propertyCount() {
        return Math.toIntExact(repository.countPublicAvailable(LocalDateTime.now()));
    }

    // The card query never loads the full property DTO or document collection.
    private Map<String, Object> cardFields(PropertyRepository.PublicCard p) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", p.getId());
        row.put("profileId", p.getProfileId());
        row.put("title", p.getTitle());
        row.put("propertyType", p.getPropertyType());
        row.put("pricingMethod", p.getPricingMethod());
        row.put("price", p.getPrice() == null ? null : p.getPrice().toPlainString());
        row.put("area", p.getArea());
        row.put("frontageWidth", p.getFrontageWidth());
        row.put("city", p.getCity());
        row.put("district", p.getDistrict());
        row.put("ward", p.getWard());
        row.put("street", p.getStreet());
        row.put("status", p.getStatus());
        row.put("priorityUntil", p.getPriorityUntil() == null ? null : p.getPriorityUntil().toString());
        row.put("thumbnailUrl", images.findCardImageUrls(p.getId(), PageRequest.of(0, 1))
                .stream().findFirst().orElse(null));
        return row;
    }

    @QueryMapping
    public Map<String, Object> property(@Argument("id") String id) {
        if (id == null || !id.matches("[A-Za-z0-9_-]{1,80}")) return null;
        var candidate = repository.findById(id).orElse(null);
        if (candidate == null || !visible(candidate.getStatus(), candidate.getExpiresAt())) return null;
        var result = service.getPropertyDetail(id);
        return visible(result.getStatus(), result.getExpiresAt()) ? publicFields(result) : null;
    }

    private static boolean visible(String status, LocalDateTime expiresAt) {
        return "AVAILABLE".equals(status) && (expiresAt == null || expiresAt.isAfter(LocalDateTime.now()));
    }

    private static Map<String, Object> publicFields(PropertyResponse p) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", p.getId());
        row.put("profileId", p.getProfileId());
        row.put("title", p.getTitle());
        row.put("propertyType", p.getPropertyType());
        row.put("pricingMethod", p.getPricingMethod());
        row.put("price", p.getPrice() == null ? null : p.getPrice().toPlainString());
        row.put("priceType", p.getPriceType());
        row.put("area", p.getArea());
        row.put("frontageWidth", p.getFrontageWidth());
        row.put("city", p.getCity());
        row.put("district", p.getDistrict());
        row.put("ward", p.getWard());
        row.put("street", p.getStreet());
        row.put("status", p.getStatus());
        row.put("priorityUntil", p.getPriorityUntil() == null ? null : p.getPriorityUntil().toString());
        row.put("latitude", p.getLatitude());
        row.put("longitude", p.getLongitude());
        row.put("description", p.getDescription());
        row.put("images", p.getImages() == null ? List.of() : p.getImages().stream().map(img -> {
            Map<String,Object> image = new LinkedHashMap<>();
            image.put("id", img.getId());
            image.put("imageUrl", img.getImageUrl());
            return image;
        }).toList());
        return row;
    }
}
