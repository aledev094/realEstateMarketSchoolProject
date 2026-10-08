package realEstateMarket.profile_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import realEstateMarket.profile_service.entity.Report;

@Repository
public interface ReportRepository extends JpaRepository<Report, String> {
    // Hỗ trợ chặn spam Report
    boolean existsByReporterProfileIdAndReportedEntityId(String reporterProfileId, String reportedEntityId);
}