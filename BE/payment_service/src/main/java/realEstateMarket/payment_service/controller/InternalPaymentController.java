package realEstateMarket.payment_service.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import realEstateMarket.payment_service.dto.PostFeeRequest;
import realEstateMarket.payment_service.dto.TransactionResponse;
import realEstateMarket.payment_service.security.InternalKeyGuard;
import realEstateMarket.payment_service.service.PaymentService;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@RestController @RequiredArgsConstructor
@RequestMapping("/internal/payments")
public class InternalPaymentController {
    private final PaymentService service;
    private final InternalKeyGuard guard;
    @Value("${app.demo.enabled:false}") private boolean demoEnabled;
    @org.springframework.beans.factory.annotation.Value("${LANDVISTA_DEMO_CHECKOUT_BASE:}") private String demoCheckoutBase;
    @Value("${app.demo.key:}") private String demoKey;

    @PostMapping("/transactions/{id}/simulate-success")
    public TransactionResponse simulateSuccess(
        @RequestHeader(value="X-Demo-Key",required=false) String provided,@PathVariable String id) {
        if (!demoEnabled || (demoCheckoutBase != null && !demoCheckoutBase.isBlank()) || demoKey.isBlank() || provided == null ||
            !MessageDigest.isEqual(demoKey.getBytes(StandardCharsets.UTF_8),
                                   provided.getBytes(StandardCharsets.UTF_8)))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Demo confirmation disabled or invalid key");
        return service.confirmDemo(id);
    }

    @PostMapping("/post-fees")
    public TransactionResponse postFee(@RequestHeader(value="X-Internal-Key",required=false) String key,
                                      @Valid @RequestBody PostFeeRequest request) {
        guard.require(key);
        return service.chargePostFee(request);
    }
}
