package realEstateMarket.property_service.util;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.List;

public final class GeoPolygonUtil {
    private static final ObjectMapper MAPPER = new ObjectMapper();

    private GeoPolygonUtil() {}

    public static boolean containsPoint(String geometryJson, Double lat, Double lng) {
        if (geometryJson == null || geometryJson.isBlank() || lat == null || lng == null) {
            return false;
        }
        try {
            JsonNode root = MAPPER.readTree(geometryJson);
            JsonNode geometry = root.has("geometry") ? root.get("geometry") : root;
            String type = geometry.path("type").asText("");
            JsonNode coords = geometry.path("coordinates");

            if ("Polygon".equalsIgnoreCase(type)) {
                return checkPolygonRings(coords, lat, lng);
            }
            if ("MultiPolygon".equalsIgnoreCase(type) && coords.isArray()) {
                for (JsonNode polyCoords : coords) {
                    if (checkPolygonRings(polyCoords, lat, lng)) return true;
                }
            }
        } catch (Exception ignored) {}
        return false;
    }

    private static boolean checkPolygonRings(JsonNode rings, double lat, double lng) {
        if (!rings.isArray() || rings.isEmpty()) return false;
        // Ring 0 là đường bao ngoài; các ring sau (nếu có) là vùng lỗ rỗng bên trong
        if (!pointInRing(parseRing(rings.get(0)), lat, lng)) return false;
        for (int i = 1; i < rings.size(); i++) {
            if (pointInRing(parseRing(rings.get(i)), lat, lng)) return false;
        }
        return true;
    }

    private static List<double[]> parseRing(JsonNode ringNode) {
        List<double[]> points = new ArrayList<>();
        if (ringNode != null && ringNode.isArray()) {
            for (JsonNode pt : ringNode) {
                if (pt.isArray() && pt.size() >= 2) {
                    // GeoJSON lưu [longitude, latitude] -> đổi về [lat, lng]
                    double pLng = pt.get(0).asDouble();
                    double pLat = pt.get(1).asDouble();
                    points.add(new double[]{pLat, pLng});
                }
            }
        }
        return points;
    }

    // Ray-Casting algorithm
    private static boolean pointInRing(List<double[]> ring, double lat, double lng) {
        if (ring.size() < 3) return false;
        boolean inside = false;
        for (int i = 0, j = ring.size() - 1; i < ring.size(); j = i++) {
            double latI = ring.get(i)[0], lngI = ring.get(i)[1];
            double latJ = ring.get(j)[0], lngJ = ring.get(j)[1];

            boolean intersect = ((lngI > lng) != (lngJ > lng))
                    && (lat < (latJ - latI) * (lng - lngI) / ((lngJ - lngI) + 1e-15) + latI);
            if (intersect) inside = !inside;
        }
        return inside;
    }
}