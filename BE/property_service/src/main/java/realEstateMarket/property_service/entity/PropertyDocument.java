package realEstateMarket.property_service.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "property_documents")
@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class PropertyDocument {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    @Column(length = 36, updatable = false, nullable = false)
    private String id;
    @Column(nullable = false, length = 36)
    private String propertyId;
    @Column(nullable = false)
    private String name;
    @Column(nullable = false, length = 1000)
    private String documentUrl;
    @Column(nullable = false, length = 100)
    private String contentType;
    @Column(nullable = false)
    private long size;
    @Column(nullable = false)
    private int position;
}
