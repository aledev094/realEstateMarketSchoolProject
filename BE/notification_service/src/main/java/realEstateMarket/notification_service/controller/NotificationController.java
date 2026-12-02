package realEstateMarket.notification_service.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.*;
import realEstateMarket.notification_service.dto.NotificationResponse;
import realEstateMarket.notification_service.security.TokenAccount;
import realEstateMarket.notification_service.service.NotificationService;
import java.util.Map;

@CrossOrigin(originPatterns = "*")
@RestController @RequiredArgsConstructor
@RequestMapping("/api/notifications")
public class NotificationController {
    private final NotificationService service;
    private final TokenAccount actor;

    @GetMapping
    public Page<NotificationResponse> mine(@RequestHeader(value="Authorization",required=false) String authorization,
                                           @RequestParam(defaultValue="0") int page,
                                           @RequestParam(defaultValue="20") int size) {
        return service.list(actor.requireAccount(authorization), page, size);
    }
    @GetMapping("/unread-count")
    public Map<String,Long> unread(@RequestHeader(value="Authorization",required=false) String authorization) {
        return Map.of("unreadCount",service.unreadCount(actor.requireAccount(authorization)));
    }
    @PatchMapping("/{id}/read")
    public NotificationResponse markRead(@RequestHeader(value="Authorization",required=false) String authorization,
                                         @PathVariable String id) {
        return service.markRead(actor.requireAccount(authorization), id);
    }
    @PatchMapping("/read-all")
    public Map<String,Integer> markAllRead(@RequestHeader(value="Authorization",required=false) String authorization) {
        return Map.of("updated",service.markAllRead(actor.requireAccount(authorization)));
    }
}
