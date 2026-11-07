package realEstateMarket.notification_service.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import realEstateMarket.notification_service.dto.NotificationCreateRequest;
import realEstateMarket.notification_service.dto.NotificationResponse;
import realEstateMarket.notification_service.security.InternalKeyGuard;
import realEstateMarket.notification_service.service.NotificationService;

@RestController @RequiredArgsConstructor
@RequestMapping("/internal/notifications")
public class InternalNotificationController {
    private final NotificationService service;
    private final InternalKeyGuard guard;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public NotificationResponse create(@RequestHeader(value="X-Internal-Key", required=false) String key,
                                        @Valid @RequestBody NotificationCreateRequest request) {
        guard.require(key);
        return service.create(request);
    }
}
