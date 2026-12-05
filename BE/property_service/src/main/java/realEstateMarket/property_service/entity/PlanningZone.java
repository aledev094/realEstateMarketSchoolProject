package realEstateMarket.property_service.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "planning_zones")
@Data
public class PlanningZone {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "zone_code", length = 50)
    private String zoneCode;

    @Column(nullable = false, length = 255)
    private String name;

    @Column(name = "zone_type", nullable = false, length = 50)
    private String zoneType = "GIAI_TOA_HA_TANG";

    @Column(nullable = false, length = 20)
    private String severity = "HIGH";

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "geojson_polygon", nullable = false, columnDefinition = "LONGTEXT")
    private String geojsonPolygon;

    @Column(nullable = false)
    private Boolean active = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }
}