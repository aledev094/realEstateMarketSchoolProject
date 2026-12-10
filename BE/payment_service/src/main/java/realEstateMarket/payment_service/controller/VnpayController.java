package realEstateMarket.payment_service.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.*;
import realEstateMarket.payment_service.dto.TopupRequest;
import realEstateMarket.payment_service.security.TokenAccount;
import realEstateMarket.payment_service.service.VnpayService;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/payments/vnpay")
public class VnpayController {
    private final VnpayService service;
    private final TokenAccount actor;
    private final realEstateMarket.payment_service.service.VnpayReconciliationService reconciliation;

    @PostMapping("/topups/{id}/reconcile")
    public ResponseEntity<realEstateMarket.payment_service.dto.TransactionResponse> reconcile(
            @RequestHeader(value="Authorization", required=false) String bearer, @PathVariable String id) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(reconciliation.reconcile(actor.requireAccount(bearer), id));
    }

    @GetMapping("/mode")
    public ResponseEntity<Map<String, String>> mode(
            @RequestHeader(value="Authorization", required=false) String bearer) {
        actor.requireAccount(bearer);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(Map.of("mode", service.topupMode()));
    }

    @PostMapping("/topups")
    public ResponseEntity<VnpayService.Checkout> create(
            @RequestHeader(value="Authorization", required=false) String bearer,
            @Valid @RequestBody TopupRequest request, HttpServletRequest http) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(service.createTopup(actor.requireAccount(bearer), request.amount(), http.getRemoteAddr()));
    }

    @GetMapping("/ipn")
    public ResponseEntity<Map<String, String>> ipn(@RequestParam MultiValueMap<String, String> input) {
        Map<String, String> result;
        try { result = service.receiveIpn(singleValues(input)); }
        catch (IllegalArgumentException e) { result = VnpayService.reply("97", "Invalid parameters"); }
        catch (RuntimeException e) { result = VnpayService.reply("99", "Temporary processing error"); }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(result);
    }

    @org.springframework.beans.factory.annotation.Value("${VNPAY_FRONTEND_RETURN_URL:}")
    private String frontendReturnUrl;

    @GetMapping(value="/return", produces="text/html;charset=UTF-8")
    public ResponseEntity<String> returnPage(@RequestParam MultiValueMap<String, String> input) {
        Map<String, String> result;
        try { result = service.browserReturn(singleValues(input)); }
        catch (IllegalArgumentException e) { result = Map.of("status", "INVALID"); }
        boolean valid = "VERIFY_IN_WALLET_HISTORY".equals(result.get("status"));
        String message = valid
                ? "Đã nhận được phản hồi từ VNPay. Vui lòng kiểm tra lịch sử và số dư ví; kết quả cuối cùng do IPN xác nhận."
                : "Phản hồi không hợp lệ hoặc chưa thể xác minh. Vui lòng kiểm tra lịch sử giao dịch.";
        String link = "";
        try {
            java.net.URI uri = java.net.URI.create(frontendReturnUrl);
            if ("https".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null
                    && uri.getUserInfo() == null && uri.getQuery() == null && uri.getFragment() == null
                    && "/upgrade-account.html".equals(uri.getPath())) {
                link = "<p><a href=\"" + org.springframework.web.util.HtmlUtils.htmlEscape(uri.toASCIIString())
                        + "\">Quay lại Ví &amp; nâng cấp</a></p>";
            }
        } catch (RuntimeException ignored) { /* no optional link */ }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .header("Referrer-Policy", "no-referrer")
                .header("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'; base-uri 'none'")
                .contentType(new org.springframework.http.MediaType("text", "html", java.nio.charset.StandardCharsets.UTF_8))
                .body("<!doctype html><html lang=\"vi\"><meta charset=\"utf-8\"><title>LandVista - VNPAY Sandbox</title>"
                        + "<h1>VNPAY Sandbox</h1><p>" + message + "</p>"
                        + "<p>Bạn có thể đóng tab này và quay lại cửa sổ LandVista ban đầu.</p>" + link + "</html>");
    }

    private static Map<String, String> singleValues(MultiValueMap<String, String> input) {
        Map<String, String> params = new LinkedHashMap<>();
        if (input.size() > 40) throw new IllegalArgumentException("Too many parameters");
        input.forEach((key, values) -> {
            if (!key.startsWith("vnp_")) return;
            if (key.length() > 60 || values == null || values.size() != 1
                    || values.get(0) == null || values.get(0).length() > 1000) {
                throw new IllegalArgumentException("Ambiguous parameters");
            }
            params.put(key, values.get(0));
        });
        return params;
    }
}
