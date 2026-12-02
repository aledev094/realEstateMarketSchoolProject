package realEstateMarket.payment_service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import realEstateMarket.payment_service.dto.*;
import realEstateMarket.payment_service.entity.*;
import realEstateMarket.payment_service.repository.*;
import realEstateMarket.payment_service.service.PaymentService;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import realEstateMarket.payment_service.service.PaymentEvent;

@ExtendWith(MockitoExtension.class)
class PaymentServiceUnitTest {
    @Mock TransactionRepository transactions;
    @Mock WalletRepository wallets;
    @Mock VipMembershipRepository memberships;
    @Mock ApplicationEventPublisher events;
    @InjectMocks PaymentService service;

    @BeforeEach void defaults() {
        ReflectionTestUtils.setField(service,"vipPrice",new BigDecimal("99000"));
        ReflectionTestUtils.setField(service,"vipDurationDays",30L);
        ReflectionTestUtils.setField(service,"qrExpiryMinutes",30L);
    }
    @Test void cannotBuyVipWithoutFunds() {
        Wallet wallet=Wallet.builder().accountId("alice").balance(new BigDecimal("1000")).build();
        when(wallets.lockByAccountId("alice")).thenReturn(Optional.of(wallet));
        assertThrows(ResponseStatusException.class, () ->
            service.purchaseVip("alice",new VipPurchaseRequest("WALLET")));
        verify(transactions,never()).save(any());
    }
    @Test void repeatDemoCallbackDoesNotCreditTwice() {
        Transaction tx=Transaction.builder().id("tx1").accountId("alice").status("SUCCESS")
            .transactionType("DEPOSIT").paymentMethod("DEMO_QR").amount(new BigDecimal("10000")).build();
        when(transactions.lockById("tx1")).thenReturn(Optional.of(tx));
        assertEquals("SUCCESS",service.confirmDemo("tx1").status());
        verifyNoInteractions(wallets,memberships,events);
    }
    @Test void successfulDemoDepositCreditsWalletOnce() {
        Transaction tx=Transaction.builder().id("tx2").accountId("alice").status("PENDING")
            .transactionType("DEPOSIT").paymentMethod("DEMO_QR").amount(new BigDecimal("20000"))
            .expiresAt(LocalDateTime.now().plusMinutes(5)).build();
        Wallet wallet=Wallet.builder().accountId("alice").balance(new BigDecimal("5000")).build();
        when(transactions.lockById("tx2")).thenReturn(Optional.of(tx));
        when(wallets.lockByAccountId("alice")).thenReturn(Optional.of(wallet));
        when(wallets.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(transactions.save(any())).thenAnswer(inv -> inv.getArgument(0));
        assertEquals("SUCCESS",service.confirmDemo("tx2").status());
        assertEquals(0,wallet.getBalance().compareTo(new BigDecimal("25000")));
        verify(events,times(1)).publishEvent(any(PaymentEvent.class));
    }
    @Test void cancelledTopupCannotCreditWallet() {
        Transaction tx=Transaction.builder().id("cancel1").accountId("alice").status("PENDING").transactionType("DEPOSIT").paymentMethod("DEMO_QR").amount(new BigDecimal("20000")).expiresAt(LocalDateTime.now().plusMinutes(3)).build();
        when(transactions.lockById("cancel1")).thenReturn(Optional.of(tx));
        assertEquals("CANCELLED",service.cancelOwnedTopup("alice","cancel1").status());
        assertEquals("CANCELLED",service.declineDemoTopup("cancel1").status());
        assertThrows(ResponseStatusException.class,()->service.confirmDemo("cancel1"));
        verifyNoInteractions(wallets,memberships,events);
    }
    @Test void expiredStatusIsPersistedAndCannotBePaid() {
        Transaction tx=Transaction.builder().id("expired1").accountId("alice").status("PENDING").transactionType("DEPOSIT").paymentMethod("DEMO_QR").amount(new BigDecimal("20000")).expiresAt(LocalDateTime.now().minusSeconds(1)).build();
        when(transactions.lockById("expired1")).thenReturn(Optional.of(tx));
        assertEquals("EXPIRED",service.getOwned("alice","expired1").status());
        assertEquals("EXPIRED",service.declineDemoTopup("expired1").status());
        assertThrows(ResponseStatusException.class,()->service.confirmDemo("expired1"));
        verifyNoInteractions(wallets,memberships,events);
    }
    @Test void paidCannotBeCancelledOrCreditedAgain() {
        Transaction tx=Transaction.builder().id("paid1").accountId("alice").status("SUCCESS").transactionType("DEPOSIT").paymentMethod("DEMO_QR").amount(new BigDecimal("20000")).build();
        when(transactions.lockById("paid1")).thenReturn(Optional.of(tx));
        assertEquals("SUCCESS",service.cancelOwnedTopup("alice","paid1").status());
        assertEquals("SUCCESS",service.confirmDemo("paid1").status());
        verifyNoInteractions(wallets,memberships,events);
    }
    @Test void otherAccountCannotCancel() {
        Transaction tx=Transaction.builder().id("private1").accountId("alice").status("PENDING").transactionType("DEPOSIT").paymentMethod("DEMO_QR").expiresAt(LocalDateTime.now().plusMinutes(1)).build();
        when(transactions.lockById("private1")).thenReturn(Optional.of(tx));
        assertThrows(ResponseStatusException.class,()->service.cancelOwnedTopup("bob","private1"));
        assertEquals("PENDING",tx.getStatus());verifyNoInteractions(wallets,memberships,events);
    }
    @Test void refusesExpiredQr() {
        Transaction tx=Transaction.builder().id("tx3").status("PENDING")
            .paymentMethod("DEMO_QR").expiresAt(LocalDateTime.now().minusMinutes(1)).build();
        when(transactions.lockById("tx3")).thenReturn(Optional.of(tx));
        assertThrows(ResponseStatusException.class,() -> service.confirmDemo("tx3"));
    }
}
