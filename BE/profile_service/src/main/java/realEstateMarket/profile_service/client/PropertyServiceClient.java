package realEstateMarket.profile_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

// name: Tên của service muốn gọi tới
// url: Đường dẫn tạm thời của service đó (giả sử property-service chạy ở port 8083)
@FeignClient(name = "property-service", url = "http://localhost:8083")
public interface PropertyServiceClient {

    // Khai báo một endpoint giả định bên property-service dùng để check trạng thái lịch hẹn
    @GetMapping("/api/appointments/check-meeting")
    boolean checkMeetingStatus(
            @RequestParam("buyerProfileId") String buyerProfileId,
            @RequestParam("propertyId") String propertyId
    );
}