package realEstateMarket.payment_service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import realEstateMarket.payment_service.entity.Transaction;
import realEstateMarket.payment_service.entity.Wallet;
import realEstateMarket.payment_service.repository.TransactionRepository;
import realEstateMarket.payment_service.repository.WalletRepository;
import realEstateMarket.payment_service.service.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class VnpayServiceTest {
    private static final String SECRET = "unit-test-only-secret";
    private static final String REF = "VNP0123456789abcdef0123456789abcdef";
    private static final BigDecimal AMOUNT = new BigDecimal("20000");
    private TransactionRepository transactions;
    private WalletRepository wallets;
    private ApplicationEventPublisher events;
    private VnpayService service;

    @BeforeEach void setup() {
        transactions = mock(TransactionRepository.class);
        wallets = mock(WalletRepository.class);
        events = mock(ApplicationEventPublisher.class);
        service = new VnpayService(transactions,wallets,events);
        ReflectionTestUtils.setField(service,"enabled",true);
        ReflectionTestUtils.setField(service,"merchant","TEST1234");
        ReflectionTestUtils.setField(service,"secret",SECRET);
        ReflectionTestUtils.setField(service,"returnUrl","https://example.invalid/api/payments/vnpay/return");
        ReflectionTestUtils.setField(service,"demoEnabled",false);
    }
    private Map<String,String> callback(String amount, String code, String status) {
        var p = new HashMap<>(Map.of("vnp_TmnCode","TEST1234","vnp_TxnRef",REF,"vnp_Amount",amount,
                "vnp_ResponseCode",code,"vnp_TransactionStatus",status,"vnp_TransactionNo","123456789"));
        p.put("vnp_SecureHash",VnpayProtocol.sign(p,SECRET));
        return p;
    }
    private Transaction pending(String method) {
        var tx=Transaction.builder().id("tx-vnp").accountId("alice").amount(AMOUNT).transactionReference(REF)
                .paymentMethod(method).transactionType("DEPOSIT").status("PENDING")
                .expiresAt(LocalDateTime.now().minusMinutes(1)).build();
        when(transactions.lockByTransactionReference(REF)).thenReturn(Optional.of(tx));
        return tx;
    }
    @Test void topupModeFailsClosedAndPreservesDemo() {
        assertEquals("VNPAY",service.topupMode());
        ReflectionTestUtils.setField(service,"demoEnabled",true);
        assertEquals("UNAVAILABLE",service.topupMode());
        ReflectionTestUtils.setField(service,"enabled",false);
        assertEquals("DEMO",service.topupMode());
        ReflectionTestUtils.setField(service,"demoEnabled",false);
        assertEquals("UNAVAILABLE",service.topupMode());
        ReflectionTestUtils.setField(service,"enabled",true);
        ReflectionTestUtils.setField(service,"secret","");
        assertEquals("UNAVAILABLE",service.topupMode());
        verifyNoInteractions(transactions,wallets,events);
    }
    @Test void disabledDoesNotCreateOrCredit() {
        ReflectionTestUtils.setField(service,"enabled",false);
        assertThrows(ResponseStatusException.class,()->service.createTopup("alice",AMOUNT,"127.0.0.1"));
        assertEquals("99",service.receiveIpn(callback("2000000","00","00")).get("RspCode"));
        verifyNoInteractions(transactions,wallets,events);
    }
    @Test void rejectsDemoModeBeforeCreatingPayment() {
        ReflectionTestUtils.setField(service,"demoEnabled",true);
        assertThrows(ResponseStatusException.class,()->service.createTopup("alice",AMOUNT,"127.0.0.1"));
        verifyNoInteractions(transactions,wallets,events);
    }
    @Test void createsSignedSandboxUrlAndPendingTransaction() {
        when(transactions.save(any(Transaction.class))).thenAnswer(i -> i.getArgument(0));
        var checkout=service.createTopup("alice",AMOUNT,"127.0.0.1");
        assertEquals("PENDING",checkout.transaction().status());
        assertEquals("VNPAY_SANDBOX",checkout.transaction().paymentMethod());
        assertTrue(checkout.checkoutUrl().startsWith(VnpayProtocol.SANDBOX_PAY_URL+"?"));
        assertTrue(checkout.checkoutUrl().contains("vnp_Amount=2000000"));
        assertTrue(checkout.checkoutUrl().contains("vnp_SecureHash="));
        assertFalse(checkout.checkoutUrl().contains(SECRET));
        verifyNoInteractions(wallets,events);
    }
    @Test void invalidSignatureNeverReadsTransaction() {
        var p=callback("2000000","00","00"); p.put("vnp_Amount","9999999");
        assertEquals("97",service.receiveIpn(p).get("RspCode"));
        verifyNoInteractions(transactions,wallets,events);
    }
    @Test void wrongAmountWithValidSignatureNeverCredits() {
        var tx=pending("VNPAY_SANDBOX");
        assertEquals("04",service.receiveIpn(callback("2000001","00","00")).get("RspCode"));
        assertEquals("PENDING",tx.getStatus()); verifyNoInteractions(wallets,events);
    }
    @Test void cannotCreditDemoTransactionViaVnpay() {
        var tx=pending("DEMO_QR");
        assertEquals("01",service.receiveIpn(callback("2000000","00","00")).get("RspCode"));
        assertEquals("PENDING",tx.getStatus()); verifyNoInteractions(wallets,events);
    }
    @Test void signedLateSuccessCreditsExactlyOnce() {
        var tx=pending("VNPAY_SANDBOX");
        var wallet=Wallet.builder().accountId("alice").balance(new BigDecimal("5000")).build();
        when(wallets.lockByAccountId("alice")).thenReturn(Optional.of(wallet));
        var p=callback("2000000","00","00");
        assertEquals("00",service.receiveIpn(p).get("RspCode"));
        assertEquals("02",service.receiveIpn(p).get("RspCode"));
        assertEquals("SUCCESS",tx.getStatus());
        assertEquals(0,wallet.getBalance().compareTo(new BigDecimal("25000")));
        verify(wallets,times(1)).save(wallet); verify(events,times(1)).publishEvent(any(PaymentEvent.class));
    }
    @Test void confirmedFailureDoesNotCredit() {
        var tx=pending("VNPAY_SANDBOX");
        assertEquals("00",service.receiveIpn(callback("2000000","24","02")).get("RspCode"));
        assertEquals("FAILED",tx.getStatus()); verifyNoInteractions(wallets,events);
    }
    @Test void unresolvedStatusRemainsPending() {
        var tx=pending("VNPAY_SANDBOX");
        assertEquals("99",service.receiveIpn(callback("2000000","00","01")).get("RspCode"));
        assertEquals("PENDING",tx.getStatus()); verifyNoInteractions(wallets,events);
    }
    @Test void returnUrlNeverWritesWallet() {
        assertEquals("VERIFY_IN_WALLET_HISTORY",service.browserReturn(callback("2000000","00","00")).get("status"));
        verifyNoInteractions(transactions,wallets,events);
    }
}
