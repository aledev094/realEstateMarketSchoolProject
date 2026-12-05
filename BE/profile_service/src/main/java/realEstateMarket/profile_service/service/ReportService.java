package realEstateMarket.profile_service.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import realEstateMarket.profile_service.dto.request.ReportRequest;
import realEstateMarket.profile_service.dto.response.ReportResponse;
import realEstateMarket.profile_service.entity.Report;
import realEstateMarket.profile_service.repository.ReportRepository;

@Service
@RequiredArgsConstructor
public class ReportService {

    private final ReportRepository reportRepository;

    @Transactional
    public ReportResponse createReport(ReportRequest request) {
        if (request.getReportedEntityId() == null || request.getReportedEntityId().isBlank()
                || request.getReportType() == null || request.getReportType().isBlank()
                || request.getReason() == null || request.getReason().isBlank()) {
            throw new IllegalArgumentException("Vui lòng nhập đầy đủ đối tượng, loại báo cáo và lý do.");
        }
        if (request.getReporterProfileId().equals(request.getReportedEntityId())) {
            throw new IllegalArgumentException("Bạn không thể tự báo cáo chính mình.");
        }
        // Kiểm tra spam: Một người chỉ được report một đối tượng 1 lần
        if (reportRepository.existsByReporterProfileIdAndReportedEntityId(
                request.getReporterProfileId(), request.getReportedEntityId())) {
            throw new RuntimeException("Bạn đã gửi báo cáo cho đối tượng này rồi!");
        }

        Report report = Report.builder()
                .reporterProfileId(request.getReporterProfileId())
                .reportedEntityId(request.getReportedEntityId().trim())
                .reportType(request.getReportType().trim())
                .reason(request.getReason().trim())
                .build();

        Report savedReport = reportRepository.save(report);
        return mapToResponse(savedReport);
    }

    public java.util.List<ReportResponse> getAllReports() {
        return reportRepository.findAll(org.springframework.data.domain.Sort.by("createdAt").descending())
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional
    public ReportResponse updateReportStatus(String reportId, String newStatus) {
        if (!java.util.Set.of("PENDING", "RESOLVED", "DISMISSED").contains(newStatus)) {
            throw new IllegalArgumentException("Trạng thái báo cáo không hợp lệ.");
        }
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn báo cáo!"));

        report.setStatus(newStatus); // Ví dụ: RESOLVED, DISMISSED
        return mapToResponse(reportRepository.save(report));
    }

    private ReportResponse mapToResponse(Report report) {
        return ReportResponse.builder()
                .id(report.getId())
                .reporterProfileId(report.getReporterProfileId())
                .reportedEntityId(report.getReportedEntityId())
                .reportType(report.getReportType())
                .reason(report.getReason())
                .status(report.getStatus())
                .createdAt(report.getCreatedAt())
                .updatedAt(report.getUpdatedAt())
                .build();
    }
}