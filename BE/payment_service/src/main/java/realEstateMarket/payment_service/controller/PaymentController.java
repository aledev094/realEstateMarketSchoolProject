package realEstateMarket.payment_service.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import realEstateMarket.payment_service.dto.*;
import realEstateMarket.payment_service.security.TokenAccount;
import realEstateMarket.payment_service.service.PaymentService;
import realEstateMarket.payment_service.service.QrImageService;
import java.math.BigDecimal;
import java.util.Map;

@RestController @RequiredArgsConstructor
@CrossOrigin(originPatterns="*")
@RequestMapping("/api/payments")
public class PaymentController {
    private final PaymentService service;
    private final TokenAccount actor;
    private final QrImageService qr;
    @GetMapping("/plans")
    public java.util.List<AccountPlan> plans() { return AccountPlan.all(); }
    @PostMapping("/plan-purchases")
    public TransactionResponse purchasePlan(@RequestHeader(value="Authorization",required=false) String token,
            @Valid @RequestBody PlanPurchaseRequest request) {
        return service.purchasePlan(actor.requireAccount(token),request);
    }
    @org.springframework.beans.factory.annotation.Value("${app.vip.price:99000}")
    private BigDecimal configuredPrice;
    @org.springframework.beans.factory.annotation.Value("${app.vip.duration-days:30}")
    private long configuredDays;

    @org.springframework.beans.factory.annotation.Value("${app.demo.enabled:false}")
    private boolean demoEnabled;
    @org.springframework.beans.factory.annotation.Value("${LANDVISTA_DEMO_CHECKOUT_BASE:}") private String demoCheckoutBase;

    @PostMapping("/topups")
    public TransactionResponse topup(@RequestHeader(value="Authorization",required=false) String bearer,
                                     @Valid @RequestBody TopupRequest request) {
        String accountId = actor.requireAccount(bearer);
        if (!demoEnabled) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN, "Cổng thanh toán demo chưa được bật.");
        return service.createTopup(accountId,request);
    }

    @PostMapping("/topups/{id}/confirm-demo")
    public TransactionResponse confirmTopupDemo(@RequestHeader(value="Authorization",required=false) String bearer,
                                                @PathVariable String id) {
        if (!demoEnabled || (demoCheckoutBase != null && !demoCheckoutBase.isBlank())) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN, "Chế độ xác nhận nạp tiền demo đang tắt.");
        }
        return service.confirmOwnedDemo(actor.requireAccount(bearer), id);
    }
    @PostMapping("/topups/{id}/cancel")
    public TransactionResponse cancelTopup(@RequestHeader(value="Authorization",required=false) String bearer,@PathVariable String id) {
        return service.cancelOwnedTopup(actor.requireAccount(bearer),id);
    }
    @PostMapping("/vip-purchases")
    public TransactionResponse vip(@RequestHeader(value="Authorization",required=false) String bearer,
                                   @Valid @RequestBody VipPurchaseRequest request) {
        String accountId = actor.requireAccount(bearer);
        if ("DEMO_QR".equals(request.paymentMethod()) && !demoEnabled) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN, "Cổng thanh toán demo chưa được bật.");
        return service.purchaseVip(accountId,request);
    }
    @GetMapping("/wallet")
    public Map<String,Object> wallet(@RequestHeader(value="Authorization",required=false) String bearer) {
        return Map.of("balance",service.balance(actor.requireAccount(bearer)),"currency","VND");
    }
    @GetMapping("/vip")
    public VipResponse vipStatus(@RequestHeader(value="Authorization",required=false) String bearer) {
        return service.vipStatus(actor.requireAccount(bearer));
    }
    @GetMapping("/vip-price")
    public Map<String,Object> vipPrice(@RequestHeader(value="Authorization",required=false) String bearer) {
        actor.requireAccount(bearer);
        return Map.of("price",configuredPrice,"currency","VND","durationDays",configuredDays);
    }
    @GetMapping("/transactions")
    public Page<TransactionResponse> history(@RequestHeader(value="Authorization",required=false) String bearer,
                                              @RequestParam(defaultValue="0") int page,
                                              @RequestParam(defaultValue="20") int size) {
        return service.history(actor.requireAccount(bearer),page,size);
    }
    @GetMapping("/transactions/{id}")
    public TransactionResponse transaction(@RequestHeader(value="Authorization",required=false) String bearer,
                                           @PathVariable String id) {
        return service.getOwned(actor.requireAccount(bearer),id);
    }
    @GetMapping(value="/transactions/{id}/qr", produces=MediaType.IMAGE_PNG_VALUE)
    public byte[] qr(@RequestHeader(value="Authorization",required=false) String bearer,@PathVariable String id) {
        return qr.png(service.getOwned(actor.requireAccount(bearer),id).qrPayload());
    }
}
