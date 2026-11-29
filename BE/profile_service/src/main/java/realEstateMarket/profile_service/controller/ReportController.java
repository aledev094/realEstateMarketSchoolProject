package realEstateMarket.profile_service.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import realEstateMarket.profile_service.dto.request.ReportRequest;
import realEstateMarket.profile_service.dto.response.ReportResponse;
import realEstateMarket.profile_service.service.ProfileService;
import realEstateMarket.profile_service.service.ReportService;
import realEstateMarket.profile_service.service.WorkflowSession;

import java.util.List;

@CrossOrigin(originPatterns = "*")
@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;
    private final ProfileService profileService;
    private final WorkflowSession sessions;

    // Dành cho Admin: Xem danh sách tất cả báo cáo tố cáo
    @GetMapping
    public ResponseEntity<List<ReportResponse>> getAllReports(@RequestHeader("Authorization") String token) {
        sessions.admin(token);
        return ResponseEntity.ok(reportService.getAllReports());
    }

    // Dành cho User: Gửi report (xác thực người gửi từ JWT)
    @PostMapping
    public ResponseEntity<ReportResponse> createReport(
            @RequestHeader("Authorization") String token,
            @RequestBody ReportRequest request) {
        var actor = sessions.account(token);
        var profile = profileService.getProfileByAccountId(String.valueOf(actor.get("id")));
        request.setReporterProfileId(profile.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(reportService.createReport(request));
    }

    // Dành cho Admin: Cập nhật trạng thái report (RESOLVED, DISMISSED)
    @PatchMapping("/{id}/status")
    public ResponseEntity<ReportResponse> updateReportStatus(
            @PathVariable String id,
            @RequestParam String status,
            @RequestHeader("Authorization") String token) {
        sessions.admin(token);
        return ResponseEntity.ok(reportService.updateReportStatus(id, status));
    }
}
