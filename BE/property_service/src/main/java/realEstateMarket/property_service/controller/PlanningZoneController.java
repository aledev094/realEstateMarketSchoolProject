package realEstateMarket.property_service.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import realEstateMarket.property_service.client.AccountSessionClient;
import realEstateMarket.property_service.entity.PlanningZone;
import realEstateMarket.property_service.service.PlanningZoneService;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/properties/planning")
@RequiredArgsConstructor
public class PlanningZoneController {

    private final PlanningZoneService planningZoneService;
    private final AccountSessionClient accountSessionClient;

    // 1. Lấy danh sách vùng quy hoạch đang kích hoạt (công khai để vẽ lên bản đồ)
    @GetMapping("/zones")
    public List<PlanningZone> getActiveZones() {
        return planningZoneService.getActiveZones();
    }

    // 2. Admin upload file .geojson để lưu vùng quy hoạch & quét toàn bộ BĐS
    @PostMapping(value = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, Object> importGeoJsonFile(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @RequestParam("file") MultipartFile file) {
        accountSessionClient.requireAdmin(auth);
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vui lòng chọn file .geojson hợp lệ.");
        }
        try {
            String content = new String(file.getBytes(), StandardCharsets.UTF_8);
            return planningZoneService.importGeoJson(content);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Lỗi đọc file quy hoạch.");
        }
    }

    // 3. Admin quét lại thủ công
    @PostMapping("/rescan")
    public Map<String, Object> rescan(@RequestHeader(value = "Authorization", required = false) String auth) {
        accountSessionClient.requireAdmin(auth);
        return planningZoneService.rescanAllProperties();
    }

    // 4. Admin xóa vùng quy hoạch & tự động gỡ cảnh báo cho các lô đất liên quan
    @DeleteMapping("/zones/{id}")
    public Map<String, Object> deleteZone(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @PathVariable String id) {
        accountSessionClient.requireAdmin(auth);
        return planningZoneService.deleteZone(id);
    }
}