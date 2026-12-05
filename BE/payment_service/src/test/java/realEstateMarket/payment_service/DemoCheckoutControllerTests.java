package realEstateMarket.payment_service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import realEstateMarket.payment_service.controller.DemoCheckoutController;
import realEstateMarket.payment_service.dto.TransactionResponse;
import realEstateMarket.payment_service.entity.Transaction;
import realEstateMarket.payment_service.repository.TransactionRepository;
import realEstateMarket.payment_service.security.TokenAccount;
import realEstateMarket.payment_service.service.PaymentService;
import realEstateMarket.payment_service.service.QrImageService;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class DemoCheckoutControllerTests {
    PaymentService service;
    DemoCheckoutController controller;
    Transaction tx;
    @BeforeEach void setup() {
        service=mock(PaymentService.class);
        var actor=mock(TokenAccount.class);
        controller=new DemoCheckoutController(service,actor,new QrImageService(),mock(TransactionRepository.class));
        ReflectionTestUtils.setField(controller,"enabled",true);
        ReflectionTestUtils.setField(controller,"base","http://localhost:8086");
        when(actor.requireAccount("Bearer owner")).thenReturn("owner");
        tx=Transaction.builder().id("test-id").accountId("owner").transactionType("DEPOSIT")
            .paymentMethod("DEMO_QR").status("PENDING").amount(BigDecimal.TEN)
            .expiresAt(LocalDateTime.now().plusMinutes(5)).build();
        when(service.getOwned("owner","test-id")).thenAnswer(call->TransactionResponse.of(tx));
        when(service.checkoutStatus("test-id")).thenReturn(tx);
    }
    String ticket() {
        return controller.createCheckout("Bearer owner","test-id").getBody().get("checkoutUrl").split("ticket=")[1];
    }
    @Test void signedCheckoutCanPayButForgedLinkCannot() {
        var token=ticket();
        assertTrue(controller.checkout("test-id",token).getBody().contains("Xác nhận thanh toán"));
        assertThrows(ResponseStatusException.class,()->controller.pay("test-id","x".repeat(43)));
        verify(service,never()).confirmDemo(anyString());
        controller.pay("test-id",token);
        verify(service).confirmDemo("test-id");
    }
    @Test void terminalTransactionsCannotBePaidAgain() {
        var token=ticket();
        for(var status:new String[]{"SUCCESS","CANCELLED","EXPIRED"}) {
            tx.setStatus(status);
            controller.pay("test-id",token);
        }
        verify(service,never()).confirmDemo(anyString());
    }
    @Test void expiredQrCannotBeCreatedAndExpiredLinkCannotCreditWallet() {
        var token=ticket();
        tx.setExpiresAt(LocalDateTime.now().minusSeconds(1));
        assertThrows(ResponseStatusException.class,()->controller.createCheckout("Bearer owner","test-id"));
        controller.pay("test-id",token);
        verify(service,never()).confirmDemo(anyString());
    }
    @Test void demoMustBeExplicitlyEnabled() {
        ReflectionTestUtils.setField(controller,"enabled",false);
        assertThrows(ResponseStatusException.class,()->controller.createCheckout("Bearer owner","test-id"));
        verifyNoInteractions(service);
    }
}
