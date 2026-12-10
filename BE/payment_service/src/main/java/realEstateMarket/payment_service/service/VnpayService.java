package realEstateMarket.payment_service.service;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import realEstateMarket.payment_service.dto.TransactionResponse;
import realEstateMarket.payment_service.entity.Transaction;
import realEstateMarket.payment_service.entity.Wallet;
import realEstateMarket.payment_service.repository.TransactionRepository;
import realEstateMarket.payment_service.repository.WalletRepository;

import java.math.BigDecimal;
import java.net.URI;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

/** Sandbox only. Never credit a wallet from the browser return URL. */
@Service
@RequiredArgsConstructor
public class VnpayService {
    private final TransactionRepository transactions;
    private final WalletRepository wallets;
    private final ApplicationEventPublisher events;

    @Value("${VNPAY_ENABLED:false}") private boolean enabled;
    @Value("${VNPAY_TMN_CODE:}") private String merchant;
    @Value("${VNPAY_HASH_SECRET:}") private String secret;
    @Value("${VNPAY_RETURN_URL:}") private String returnUrl;
    @Value("${app.demo.enabled:false}") private boolean demoEnabled;
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");
    private static final ZoneId VNPAY_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final int PAYMENT_MINUTES = 15;

    private boolean callbackConfigured() {
        return enabled && merchant != null && merchant.matches("[A-Za-z0-9]{8}")
                && secret != null && !secret.isBlank();
    }

    private boolean validReturnUrl() {
        try {
            URI uri = URI.create(returnUrl);
            return returnUrl.length() <= 255 && "https".equalsIgnoreCase(uri.getScheme())
                    && uri.getHost() != null && uri.getUserInfo() == null
                    && uri.getQuery() == null && uri.getFragment() == null
                    && "/api/payments/vnpay/return".equals(uri.getPath());
        } catch (RuntimeException e) { return false; }
    }

    // Server-selected payment mode; never fall back to demo if VNPAY was enabled.
    public String topupMode() {
        if (!enabled) return demoEnabled ? "DEMO" : "UNAVAILABLE";
        return callbackConfigured() && validReturnUrl() && !demoEnabled ? "VNPAY" : "UNAVAILABLE";
    }

    @Transactional
    public Checkout createTopup(String accountId, BigDecimal amount, String ipAddress) {
        if (!callbackConfigured() || !validReturnUrl() || demoEnabled) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "VNPAY Sandbox is disabled or not configured; demo mode must be off.");
        }
        if (accountId == null || accountId.isBlank() || amount == null
                || amount.compareTo(new BigDecimal("10000")) < 0
                || amount.compareTo(new BigDecimal("5000000")) > 0
                || amount.stripTrailingZeros().scale() > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid top-up amount or account.");
        }
        if (ipAddress == null || !ipAddress.matches("[0-9a-fA-F:.]{1,45}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid client IP.");
        }
        String reference = "VNP" + UUID.randomUUID().toString().replace("-", "");
        ZonedDateTime now = ZonedDateTime.now(VNPAY_ZONE);
        Map<String, String> params = new LinkedHashMap<>();
        params.put("vnp_Version", "2.1.0");
        params.put("vnp_Command", "pay");
        params.put("vnp_TmnCode", merchant);
        params.put("vnp_Amount", amount.movePointRight(2).toBigIntegerExact().toString());
        params.put("vnp_CurrCode", "VND");
        params.put("vnp_TxnRef", reference);
        params.put("vnp_OrderInfo", "Nap tien vi LandVista " + reference);
        params.put("vnp_OrderType", "other");
        params.put("vnp_Locale", "vn");
        params.put("vnp_ReturnUrl", returnUrl);
        params.put("vnp_IpAddr", ipAddress);
        params.put("vnp_CreateDate", DATE.format(now));
        params.put("vnp_ExpireDate", DATE.format(now.plusMinutes(PAYMENT_MINUTES)));
        String url = VnpayProtocol.checkoutUrl(params, secret);
        Transaction tx = transactions.save(Transaction.builder()
                .accountId(accountId).amount(amount).transactionReference(reference)
                .transactionType("DEPOSIT").paymentMethod("VNPAY_SANDBOX")
                .description("Nap tien qua VNPAY Sandbox").status("PENDING")
                .qrPayload(VnpayQueryProtocol.metadata(merchant, params.get("vnp_CreateDate")))
                .expiresAt(LocalDateTime.now().plusMinutes(PAYMENT_MINUTES)).build());
        return new Checkout(TransactionResponse.of(tx), url);
    }

    private boolean validCallback(Map<String, String> params) {
        return merchant.equals(params.get("vnp_TmnCode")) && VnpayProtocol.verify(params, secret);
    }

    private static boolean amountMatches(Transaction tx, String received) {
        if (received == null || !received.matches("[0-9]{1,12}")) return false;
        return tx.getAmount().movePointRight(2).compareTo(new BigDecimal(received)) == 0;
    }

    @Transactional
    public Map<String, String> receiveIpn(Map<String, String> params) {
        if (!callbackConfigured()) return reply("99", "VNPAY not configured");
        if (!validCallback(params)) return reply("97", "Invalid signature or merchant");
        String ref = params.get("vnp_TxnRef");
        if (ref == null || !ref.matches("VNP[0-9a-f]{32}")) return reply("01", "Order not found");
        Transaction tx = transactions.lockByTransactionReference(ref).orElse(null);
        if (tx == null || !"DEPOSIT".equals(tx.getTransactionType())
                || !"VNPAY_SANDBOX".equals(tx.getPaymentMethod())) return reply("01", "Order not found");
        // Newly created VNPay transactions are bound to their original merchant.
        if (tx.getQrPayload() != null && VnpayQueryProtocol.originalDate(tx.getQrPayload(), merchant) == null)
            return reply("01", "Order not found");
        if (!amountMatches(tx, params.get("vnp_Amount"))) return reply("04", "Invalid amount");
        if (!"PENDING".equals(tx.getStatus())) return reply("02", "Order already confirmed");
        String code = params.get("vnp_ResponseCode");
        String providerStatus = params.get("vnp_TransactionStatus");
        String providerTxn = params.get("vnp_TransactionNo");
        if (code == null || !code.matches("[0-9]{2}") || providerStatus == null
                || !providerStatus.matches("[0-9]{2}") || providerTxn == null
                || !providerTxn.matches("[0-9]{1,15}")) return reply("99", "Incomplete response");
        if ("00".equals(code) && "00".equals(providerStatus)) {
            // Keep VNPAY PENDING until provider confirmation. A late, valid success IPN
            // must not be lost just because the local payment window has elapsed.
            creditDeposit(tx);
            return reply("00", "Confirm Success");
        }
        // Status 02 indicates a failed transaction. Other non-success combinations
        // are conservatively left pending for provider query/reconciliation.
        if ("02".equals(providerStatus) && !"00".equals(code)) {
            tx.setStatus("FAILED");
            tx.setCompletedAt(LocalDateTime.now());
            transactions.save(tx);
            return reply("00", "Confirm Success");
        }
        return reply("99", "Awaiting reconciliation");
    }

    private void creditDeposit(Transaction tx) {
        wallets.ensureWallet(UUID.randomUUID().toString(), tx.getAccountId());
        Wallet wallet = wallets.lockByAccountId(tx.getAccountId()).orElseThrow();
        wallet.setBalance(wallet.getBalance().add(tx.getAmount()));
        wallets.save(wallet);
        tx.setStatus("SUCCESS");
        tx.setCompletedAt(LocalDateTime.now());
        transactions.save(tx);
        events.publishEvent(new PaymentEvent(tx.getAccountId(), "VNPAY Sandbox",
                "Nap tien thanh cong: " + tx.getAmount().toPlainString() + " VND", tx.getId(), "PAYMENT_SUCCESS"));
    }

    // Called only after a direct server-to-server query; no public endpoint accepts a result payload.
    @Transactional
    public TransactionResponse applyQueryResult(String accountId, String id, Map<String,String> result) {
        if (!callbackConfigured()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
        if (!VnpayQueryProtocol.verify(result, secret) || !merchant.equals(result.get("vnp_TmnCode")))
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Invalid VNPAY query signature or merchant.");
        Transaction tx = transactions.lockById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (!accountId.equals(tx.getAccountId()) || !"VNPAY_SANDBOX".equals(tx.getPaymentMethod())
                || !"DEPOSIT".equals(tx.getTransactionType()))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        if (!tx.getTransactionReference().equals(result.get("vnp_TxnRef"))
                || VnpayQueryProtocol.originalDate(tx.getQrPayload(), merchant) == null)
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "VNPAY query reference mismatch.");
        // A concurrent IPN may already have completed the transaction. Never credit twice.
        if (!"PENDING".equals(tx.getStatus())) return TransactionResponse.of(tx);
        if (!"00".equals(result.get("vnp_ResponseCode"))) return TransactionResponse.of(tx);
        String command = result.getOrDefault("vnp_Command", "");
        if ((!command.isEmpty() && !"querydr".equals(command)) || !"01".equals(result.get("vnp_TransactionType"))
                || !amountMatches(tx, result.get("vnp_Amount")))
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "VNPAY query transaction mismatch.");
        String providerTxn = result.get("vnp_TransactionNo");
        if (providerTxn == null || !providerTxn.matches("[0-9]{1,15}"))
            return TransactionResponse.of(tx);
        String status = result.get("vnp_TransactionStatus");
        if ("00".equals(status) && !providerTxn.matches("0+")) creditDeposit(tx);
        else if ("02".equals(status)) {
            tx.setStatus("FAILED");
            tx.setCompletedAt(LocalDateTime.now());
            transactions.save(tx);
        }
        // Not found, processing, reversal/refund, and ambiguous results remain unresolved.
        return TransactionResponse.of(tx);
    }

    // Return is informational only. It never writes the transaction or wallet.
    public Map<String, String> browserReturn(Map<String, String> params) {
        if (!callbackConfigured() || !validCallback(params)) return Map.of("status", "INVALID");
        String ref = params.get("vnp_TxnRef");
        if (ref == null || !ref.matches("VNP[0-9a-f]{32}")) return Map.of("status", "INVALID");
        return Map.of("status", "VERIFY_IN_WALLET_HISTORY", "reference", ref);
    }

    public static Map<String, String> reply(String code, String message) {
        return Map.of("RspCode", code, "Message", message);
    }

    public record Checkout(TransactionResponse transaction, String checkoutUrl) {}
}
