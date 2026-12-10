package realEstateMarket.payment_service.service;

import java.math.BigDecimal;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import realEstateMarket.payment_service.entity.Transaction;
import realEstateMarket.payment_service.entity.Wallet;
import realEstateMarket.payment_service.repository.TransactionRepository;
import realEstateMarket.payment_service.repository.WalletRepository;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static realEstateMarket.payment_service.service.VnpayQueryProtocolTest.*;

class VnpayReconciliationTest {
    private TransactionRepository transactions;
    private WalletRepository wallets;
    private ApplicationEventPublisher events;
    private VnpayService settlement;
    private VnpayQueryClient client;
    private VnpayReconciliationService reconciliation;
    private Transaction tx;

    @BeforeEach void setup() {
        transactions=mock(TransactionRepository.class); wallets=mock(WalletRepository.class);
        events=mock(ApplicationEventPublisher.class); client=mock(VnpayQueryClient.class);
        settlement=new VnpayService(transactions,wallets,events);
        reconciliation=new VnpayReconciliationService(transactions,client,settlement);
        for (Object svc : new Object[]{settlement,reconciliation}) {
            ReflectionTestUtils.setField(svc,"enabled",true);
            ReflectionTestUtils.setField(svc,"merchant",MERCHANT);
            ReflectionTestUtils.setField(svc,"secret",SECRET);
        }
        ReflectionTestUtils.setField(reconciliation,"serverIp","127.0.0.1");
        tx=Transaction.builder().id("tx1").accountId("alice").transactionReference(REF)
                .transactionType("DEPOSIT").paymentMethod("VNPAY_SANDBOX").status("PENDING")
                .amount(new BigDecimal("20000")).qrPayload(VnpayQueryProtocol.metadata(MERCHANT,DATE)).build();
    }
    @Test void disabledNeverContactsProvider() {
        ReflectionTestUtils.setField(reconciliation,"enabled",false);
        assertThrows(ResponseStatusException.class,()->reconciliation.reconcile("alice","tx1"));
        verifyNoInteractions(client,transactions,wallets,events);
    }
    @Test void otherAccountCannotQuery() {
        when(transactions.findByIdAndAccountId("tx1","bob")).thenReturn(Optional.empty());
        assertThrows(ResponseStatusException.class,()->reconciliation.reconcile("bob","tx1"));
        verifyNoInteractions(client,wallets,events);
    }
    @Test void signedQueryAndLaterIpnCreditOnlyOnce() {
        when(transactions.findByIdAndAccountId("tx1","alice")).thenReturn(Optional.of(tx));
        when(transactions.lockById("tx1")).thenReturn(Optional.of(tx));
        when(transactions.lockByTransactionReference(REF)).thenReturn(Optional.of(tx));
        when(client.query(anyMap())).thenReturn(response());
        Wallet wallet=Wallet.builder().accountId("alice").balance(new BigDecimal("5000")).build();
        when(wallets.lockByAccountId("alice")).thenReturn(Optional.of(wallet));
        assertEquals("SUCCESS",reconciliation.reconcile("alice","tx1").status());
        var ipn=new java.util.HashMap<>(Map.of("vnp_TmnCode",MERCHANT,"vnp_TxnRef",REF,"vnp_Amount","2000000",
                "vnp_ResponseCode","00","vnp_TransactionStatus","00","vnp_TransactionNo","123456789"));
        ipn.put("vnp_SecureHash",VnpayProtocol.sign(ipn,SECRET));
        assertEquals("02",settlement.receiveIpn(ipn).get("RspCode"));
        assertEquals(0,wallet.getBalance().compareTo(new BigDecimal("25000")));
        verify(wallets,times(1)).save(wallet); verify(events,times(1)).publishEvent(any(PaymentEvent.class));
    }
    @Test void badSignatureWrongAmountAndRefundCannotCredit() {
        var invalid=response(); invalid.put("vnp_Amount","3000000");
        assertThrows(ResponseStatusException.class,()->settlement.applyQueryResult("alice","tx1",invalid));
        verifyNoInteractions(transactions,wallets,events);
        when(transactions.lockById("tx1")).thenReturn(Optional.of(tx));
        resign(invalid);
        assertThrows(ResponseStatusException.class,()->settlement.applyQueryResult("alice","tx1",invalid));
        var refund=response(); refund.put("vnp_TransactionType","02"); resign(refund);
        assertThrows(ResponseStatusException.class,()->settlement.applyQueryResult("alice","tx1",refund));
        assertEquals("PENDING",tx.getStatus()); verifyNoInteractions(wallets,events);
    }
    @Test void ambiguousProviderStatusStaysPendingAndExplicitFailureNeverCredits() {
        when(transactions.lockById("tx1")).thenReturn(Optional.of(tx));
        var pending=response(); pending.put("vnp_TransactionStatus","01"); resign(pending);
        assertEquals("PENDING",settlement.applyQueryResult("alice","tx1",pending).status());
        var failed=response(); failed.put("vnp_TransactionStatus","02"); resign(failed);
        assertEquals("FAILED",settlement.applyQueryResult("alice","tx1",failed).status());
        verifyNoInteractions(wallets,events);
    }
    @Test void repeatedCheckIsThrottledAndNotFoundStaysPending() {
        when(transactions.findByIdAndAccountId("tx1","alice")).thenReturn(Optional.of(tx));
        when(transactions.lockById("tx1")).thenReturn(Optional.of(tx));
        var notFound=response(); notFound.put("vnp_ResponseCode","91"); resign(notFound);
        when(client.query(anyMap())).thenReturn(notFound);
        assertEquals("PENDING",reconciliation.reconcile("alice","tx1").status());
        assertThrows(ResponseStatusException.class,()->reconciliation.reconcile("alice","tx1"));
        verify(client,times(1)).query(anyMap()); verifyNoInteractions(wallets,events);
    }
}
