package realEstateMarket.property_service.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import realEstateMarket.property_service.entity.PlanningZone;
import realEstateMarket.property_service.entity.Property;
import realEstateMarket.property_service.repository.PlanningZoneRepository;
import realEstateMarket.property_service.repository.PropertyRepository;
import realEstateMarket.property_service.util.GeoPolygonUtil;

import java.util.*;

@Service
@RequiredArgsConstructor
public class PlanningZoneService {

    private final PlanningZoneRepository zoneRepository;
    private final PropertyRepository propertyRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Transactional
    public Map<String, Object> importGeoJson(String rawGeoJson) {
        try {
            JsonNode root = objectMapper.readTree(rawGeoJson);
            List<JsonNode> features = new ArrayList<>();

            if ("FeatureCollection".equalsIgnoreCase(root.path("type").asText()) && root.path("features").isArray()) {
                root.path("features").forEach(features::add);
            } else if ("Feature".equalsIgnoreCase(root.path("type").asText())) {
                features.add(root);
            } else {
                throw new IllegalArgumentException("File GeoJSON phải có type là FeatureCollection hoặc Feature.");
            }

            List<PlanningZone> savedZones = new ArrayList<>();
            for (JsonNode feature : features) {
                JsonNode geometry = feature.path("geometry");
                if (geometry.isMissingNode() || geometry.isNull()) continue;

                JsonNode props = feature.path("properties");
                PlanningZone zone = new PlanningZone();
                zone.setId("pz-" + UUID.randomUUID().toString().substring(0, 8));
                zone.setZoneCode(props.path("zoneCode").asText("QH-" + System.currentTimeMillis()));
                zone.setName(props.path("name").asText("Vùng quy hoạch chưa đặt tên"));
                zone.setZoneType(props.path("zoneType").asText("GIAI_TOA_HA_TANG"));
                zone.setSeverity(props.path("severity").asText("HIGH"));
                zone.setDescription(props.path("description").asText(""));
                zone.setGeojsonPolygon(objectMapper.writeValueAsString(geometry));
                zone.setActive(true);
                savedZones.add(zoneRepository.save(zone));
            }

            Map<String, Object> scanSummary = rescanAllProperties();
            Map<String, Object> result = new LinkedHashMap<>();
            result.put("importedZones", savedZones.size());
            result.putAll(scanSummary);
            return result;
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalArgumentException("Không thể đọc nội dung file GeoJSON: " + e.getMessage());
        }
    }

    @Transactional
    public Map<String, Object> rescanAllProperties() {
        var activeZones = zoneRepository.findByActiveTrue();
        var allProperties = propertyRepository.findAll();

        int affectedCount = 0;
        var affectedList = new ArrayList<>();

        for (var p : allProperties) {
            boolean matched = applyPlanningCheck(p, activeZones);
            if (matched) {
                affectedCount++;
                var item = new LinkedHashMap<String, Object>();
                item.put("id", p.getId());
                item.put("title", p.getTitle());
                item.put("planningNote", p.getPlanningNote());
                affectedList.add(item);
            }
        }
        propertyRepository.saveAll(allProperties);

        var summary = new LinkedHashMap<String, Object>();
        summary.put("totalScanned", allProperties.size());
        summary.put("affectedCount", affectedCount);
        summary.put("affectedProperties", affectedList);
        return summary;
    }

    // Gọi hàm này lúc người bán tạo mới hoặc cập nhật tọa độ bài đăng
    public void checkSingleProperty(Property property) {
        List<PlanningZone> activeZones = zoneRepository.findByActiveTrue();
        applyPlanningCheck(property, activeZones);
    }

    private boolean applyPlanningCheck(Property p, List<PlanningZone> activeZones) {
        if (p.getLatitude() != null && p.getLongitude() != null) {
            for (PlanningZone zone : activeZones) {
                if (GeoPolygonUtil.containsPoint(zone.getGeojsonPolygon(), p.getLatitude(), p.getLongitude())) {
                    p.setPlanningWarning(true);
                    p.setMatchedZoneId(zone.getId());
                    String note = "Cảnh báo quy hoạch: " + zone.getName()
                            + (zone.getZoneCode() != null && !zone.getZoneCode().isBlank() ? " (" + zone.getZoneCode() + ")" : "");
                    p.setPlanningNote(note);
                    return true;
                }
            }
        }
        p.setPlanningWarning(false);
        p.setMatchedZoneId(null);
        p.setPlanningNote(null);
        return false;
    }

    public List<PlanningZone> getActiveZones() {
        return zoneRepository.findByActiveTrue();
    }

    @Transactional
    public Map<String, Object> deleteZone(String id) {
        zoneRepository.deleteById(id);
        return rescanAllProperties();
    }
}