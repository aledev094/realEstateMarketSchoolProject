package realEstateMarket.notification_service.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import realEstateMarket.notification_service.dto.NotificationCreateRequest;
import realEstateMarket.notification_service.dto.NotificationResponse;
import realEstateMarket.notification_service.entity.Notification;
import realEstateMarket.notification_service.repository.NotificationRepository;

@Service @RequiredArgsConstructor
public class NotificationService {
    private final NotificationRepository repository;

    @Transactional(readOnly=true)
    public Page<NotificationResponse> list(String accountId, int page, int size) {
        if (page < 0 || size < 1 || size > 100)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "page >= 0 and size 1..100 required");
        return repository.findByAccountIdOrderByCreatedAtDesc(accountId,
            PageRequest.of(page, size)).map(NotificationResponse::of);
    }

    @Transactional(readOnly=true)
    public long unreadCount(String accountId) { return repository.countByAccountIdAndReadFalse(accountId); }

    @Transactional
    public NotificationResponse markRead(String accountId, String notificationId) {
        Notification notification = repository.findByIdAndAccountId(notificationId, accountId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found"));
        notification.setRead(true);
        return NotificationResponse.of(repository.save(notification));
    }

    @Transactional
    public int markAllRead(String accountId) { return repository.markAllAsRead(accountId); }

    @Transactional
    public NotificationResponse create(NotificationCreateRequest request) {
        Notification notification = Notification.builder()
            .accountId(request.accountId()).title(request.title()).message(request.message())
            .relatedId(request.relatedId()).type(request.type() == null ? "SYSTEM" : request.type())
            .read(false).build();
        return NotificationResponse.of(repository.save(notification));
    }
}
