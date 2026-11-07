package realEstateMarket.notification_service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;
import realEstateMarket.notification_service.entity.Notification;
import realEstateMarket.notification_service.repository.NotificationRepository;
import realEstateMarket.notification_service.service.NotificationService;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class NotificationServiceUnitTest {
    @Mock NotificationRepository repo;
    @InjectMocks NotificationService service;

    @Test void cannotReadAnotherAccountNotification() {
        when(repo.findByIdAndAccountId("id1","other-account")).thenReturn(Optional.empty());
        assertThrows(ResponseStatusException.class, () -> service.markRead("other-account","id1"));
        verify(repo, never()).save(any());
    }
    @Test void canMarkOwnNotificationRead() {
        Notification item=Notification.builder().id("id1").accountId("owner").read(false).build();
        when(repo.findByIdAndAccountId("id1","owner")).thenReturn(Optional.of(item));
        when(repo.save(any())).thenAnswer(inv -> inv.getArgument(0));
        assertTrue(service.markRead("owner","id1").read());
    }
    @Test void rejectsInvalidPageSize() {
        assertThrows(ResponseStatusException.class, () -> service.list("account",0,101));
    }
}
