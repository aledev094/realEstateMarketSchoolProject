package realEstateMarket.payment_service.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.HtmlUtils;
import realEstateMarket.payment_service.dto.TransactionResponse;
import realEstateMarket.payment_service.entity.Transaction;
import realEstateMarket.payment_service.repository.TransactionRepository;
import realEstateMarket.payment_service.security.TokenAccount;
import realEstateMarket.payment_service.service.PaymentService;
import realEstateMarket.payment_service.service.QrImageService;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.text.NumberFormat;
import java.util.*;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/** Local classroom simulation only. Never deploy with the demo flag enabled. */
@RestController
public class DemoCheckoutController {
    private final PaymentService service;
    private final TokenAccount actor;
    private final QrImageService qr;
    private final TransactionRepository transactions;
    private final byte[] signingKey = new byte[32];
    @Value("${app.demo.enabled:false}") private boolean enabled;
    @Value("${LANDVISTA_DEMO_CHECKOUT_BASE:}") private String base;
    @Value("${LANDVISTA_DEMO_SIGNING_KEY:}") private String configuredSigningKey;
    private byte[] effectiveSigningKey() {
        return configuredSigningKey != null && configuredSigningKey.length() >= 32 ? configuredSigningKey.getBytes(StandardCharsets.UTF_8) : signingKey;
    }

    public DemoCheckoutController(PaymentService service, TokenAccount actor,
            QrImageService qr, TransactionRepository transactions) {
        this.service = service; this.actor = actor; this.qr = qr; this.transactions = transactions;
        new SecureRandom().nextBytes(signingKey);
    }

    private void requireEnabled() {
        if (!enabled || base == null || !base.matches("http://(?:localhost|127\\.0\\.0\\.1|(?:[0-9]{1,3}\\.){3}[0-9]{1,3}):8086"))
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Local demo checkout is not configured");
    }
    private String ticket(String id) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(effectiveSigningKey(), "HmacSHA256"));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(mac.doFinal(id.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) { throw new IllegalStateException(e); }
    }
    private Transaction validate(String id, String token) {
        requireEnabled();
        if (id == null || !id.matches("[a-zA-Z0-9-]{1,64}") || token == null || token.length() != 43 ||
            !MessageDigest.isEqual(ticket(id).getBytes(StandardCharsets.US_ASCII), token.getBytes(StandardCharsets.US_ASCII)))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Invalid demo checkout link");
        Transaction tx = service.checkoutStatus(id);
        if (!"DEPOSIT".equals(tx.getTransactionType()) || !"DEMO_QR".equals(tx.getPaymentMethod()))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        return tx;
    }
    @CrossOrigin(originPatterns="*")
    @GetMapping("/api/payments/topups/{id}/checkout")
    public ResponseEntity<Map<String,String>> createCheckout(
            @RequestHeader(value="Authorization",required=false) String bearer, @PathVariable String id) {
        requireEnabled();
        TransactionResponse tx = service.getOwned(actor.requireAccount(bearer),id);
        if (!"DEPOSIT".equals(tx.transactionType()) || !"DEMO_QR".equals(tx.paymentMethod()) || !"PENDING".equals(tx.status()) ||
            tx.expiresAt() == null || !tx.expiresAt().isAfter(LocalDateTime.now()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Transaction is not payable or has expired");
        String url = base + "/demo-checkout/" + id + "?ticket=" + ticket(id);
        String image = "data:image/png;base64," + Base64.getEncoder().encodeToString(qr.png(url));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(Map.of("checkoutUrl",url,"qrDataUrl",image));
    }
    @GetMapping(value="/demo-checkout/{id}",produces=MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> checkout(@PathVariable String id,@RequestParam String ticket) {
        return page(validate(id,ticket),ticket,null);
    }
    @PostMapping(value="/demo-checkout/{id}",produces=MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> pay(@PathVariable String id,@RequestParam String ticket) {
        Transaction tx = validate(id,ticket);
        if ("SUCCESS".equals(tx.getStatus())) return page(tx,ticket,null);
        if (!payable(tx)) return page(tx,ticket,null);
        try {
            // Amount and owner come exclusively from DB. confirmDemo uses a row lock and is idempotent.
            service.confirmDemo(id);
        } catch (ResponseStatusException e) {
            return page(validate(id,ticket),ticket,"Chưa hoàn tất giao dịch. Vui lòng kiểm tra lại.");
        }
        return page(validate(id,ticket),ticket,null);
    }
    @PostMapping(value="/demo-checkout/{id}/decline",produces=MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> decline(@PathVariable String id,@RequestParam String ticket) {
        validate(id,ticket);
        service.declineDemoTopup(id);
        return page(validate(id,ticket),ticket,null);
    }
    private boolean payable(Transaction tx) {
        return "PENDING".equals(tx.getStatus()) && tx.getExpiresAt()!=null && tx.getExpiresAt().isAfter(LocalDateTime.now());
    }
    private ResponseEntity<String> page(Transaction tx,String token,String error) {
        boolean done = "SUCCESS".equals(tx.getStatus());
        boolean waiting = payable(tx);
        String amount = NumberFormat.getNumberInstance(Locale.forLanguageTag("vi-VN")).format(tx.getAmount()) + " đ";
        boolean cancelled = "CANCELLED".equals(tx.getStatus());
        String title = done ? "Thanh toán thành công!" : waiting ? "Xác nhận thanh toán" : cancelled ? "Đã hủy thanh toán" : "Mã QR đã hết hạn";
        String status = done ? "Đã thanh toán" : waiting ? "Chờ xác nhận" : cancelled ? "Đã hủy" : "Hết hạn";
        String action = waiting ? "<form method='post' action='/demo-checkout/"+HtmlUtils.htmlEscape(tx.getId())+"'><input type='hidden' name='ticket' value='"+HtmlUtils.htmlEscape(token)+"'><button type='submit'>Thanh toán "+HtmlUtils.htmlEscape(amount)+"</button></form>" : "";
        if(waiting) action += "<form method='post' action='/demo-checkout/"+HtmlUtils.htmlEscape(tx.getId())+"/decline'><input type='hidden' name='ticket' value='"+HtmlUtils.htmlEscape(token)+"'><button style='margin-top:10px;background:#fff;color:#b91c1c;border:1px solid #fecaca' type='submit'>Không thanh toán</button></form>";
        String note = done ? "Số dư ví LandVista đã được cập nhật. Bạn có thể quay lại máy tính." : waiting ? "Bạn đang dùng nguồn tiền thử nghiệm. Không có tiền thật bị trừ." : cancelled ? "Bạn đã hủy giao dịch. Số dư không thay đổi." : "Mã QR không còn hiệu lực. Hãy tạo một mã mới trên LandVista.";
        String markup = """
        <!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><title>LandVista Demo Pay</title><style>
        *{box-sizing:border-box}body{margin:0;background:#f1f5f9;color:#14243a;font-family:system-ui,sans-serif;min-height:100vh;display:grid;place-items:center;padding:20px}main{width:100%;max-width:430px;background:white;border-radius:24px;padding:26px;box-shadow:0 12px 40px #173d3020}header{display:flex;align-items:center;gap:10px;font-size:19px;font-weight:800;color:#05775a}.brand{background:#047857;color:white;border-radius:12px;padding:10px}.tag{margin-left:auto;background:#fff2d5;color:#9a5c00;border-radius:30px;padding:5px 9px;font-size:11px;letter-spacing:1px}.hero{text-align:center;padding:25px 0 20px}.mark{margin:auto;display:grid;place-items:center;width:60px;height:60px;border-radius:50%;background:#dcfce7;color:#047857;font-size:28px;font-weight:800}.hero h1{font-size:19px;margin:14px 0 6px}.amount{font-size:36px;font-weight:800;letter-spacing:-1px;color:#047857}.details{border:1px solid #e2e8f0;border-radius:14px;padding:5px 15px;background:#f8fafc}.line{padding:12px 0;border-bottom:1px solid #e2e8f0;display:grid;gap:4px}.line:last-child{border:0}.label{font-size:12px;color:#64748b}.value{font-size:14px;font-weight:650;overflow-wrap:anywhere}.note{font-size:13px;line-height:1.6;color:#526176}.status{color:#047857}button{border:0;border-radius:12px;width:100%;padding:15px;background:#047857;color:white;font:inherit;font-weight:750;cursor:pointer}footer{text-align:center;font-size:11px;color:#64748b;margin-top:20px}.error{color:#b91c1c}
        </style></head><body><main><header><span class="brand">LV</span> Demo Pay <span class="tag">TEST</span></header><section class="hero"><div class="mark">{{MARK}}</div><h1>{{TITLE}}</h1><div class="amount">{{AMOUNT}}</div></section><div class="details"><div class="line"><span class="label">Đơn vị nhận</span><span class="value">LandVista</span></div><div class="line"><span class="label">Nội dung</span><span class="value">Nạp tiền vào ví</span></div><div class="line"><span class="label">Mã giao dịch</span><span class="value">{{REF}}</span></div><div class="line"><span class="label">Nguồn tiền</span><span class="value">Ví thử nghiệm (không phải tiền thật)</span></div><div class="line"><span class="label">Trạng thái</span><span class="value status">{{STATUS}}</span></div></div><p class="note">{{NOTE}}</p><p class="error">{{ERROR}}</p>{{ACTION}}<footer>LandVista Demo Pay · Cổng mô phỏng phục vụ học tập</footer></main></body></html>
        """.replace("{{MARK}}",done?"✓":waiting?"₫":"!").replace("{{TITLE}}",title).replace("{{AMOUNT}}",HtmlUtils.htmlEscape(amount)).replace("{{REF}}",HtmlUtils.htmlEscape(String.valueOf(tx.getTransactionReference()))).replace("{{STATUS}}",status).replace("{{NOTE}}",note).replace("{{ERROR}}",HtmlUtils.htmlEscape(error==null?"":error)).replace("{{ACTION}}",action);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
            .header("Referrer-Policy","no-referrer")
            .header("Content-Security-Policy","default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
            .contentType(new MediaType("text","html",StandardCharsets.UTF_8)).body(markup);
    }
}
