package realEstateMarket.profile_service.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import realEstateMarket.profile_service.dto.request.ReportRequest;
import realEstateMarket.profile_service.dto.response.ReportResponse;
import realEstateMarket.profile_service.service.ReportService;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    // Dành cho User: Gửi report
    @PostMapping
    public ResponseEntity<ReportResponse> createReport(@RequestBody ReportRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(reportService.createReport(request));
    }

    // Dành cho Admin: Cập nhật trạng thái report (RESOLVED, DISMISSED)
    @PatchMapping("/{id}/status")
    public ResponseEntity<ReportResponse> updateReportStatus(
            @PathVariable String id,
            @RequestParam String status) {
        return ResponseEntity.ok(reportService.updateReportStatus(id, status));
    }
}