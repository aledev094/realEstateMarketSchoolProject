package realEstateMarket.payment_service.service;

import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import realEstateMarket.payment_service.dto.TransactionResponse;
import realEstateMarket.payment_service.repository.TransactionRepository;

/** Owner-triggered, bounded, server-to-server reconciliation. No DB lock is held during network I/O. */
@Service
@RequiredArgsConstructor
public class VnpayReconciliationService {
    private final TransactionRepository transactions;
    private final VnpayQueryClient client;
    private final VnpayService settlement;
    @Value("${VNPAY_ENABLED:false}") private boolean enabled;
    @Value("${VNPAY_TMN_CODE:}") private String merchant;
    @Value("${VNPAY_HASH_SECRET:}") private String secret;
    @Value("${VNPAY_QUERY_IP:}") private String serverIp;
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");
    private final LinkedHashMap<String,Long> recent = new LinkedHashMap<>();
    private long lastQuery;

    // A bounded, single-instance throttle. Does not change transaction state.
    private synchronized void reserve(String account) {
        long now = System.currentTimeMillis();
        recent.entrySet().removeIf(e -> now - e.getValue() >= 30000L);
        if ((lastQuery != 0 && now - lastQuery < 1500L) || recent.containsKey(account) || recent.size() >= 512)
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Vui long cho 30 giay truoc khi tra cuu lai.");
        recent.put(account, now);
        lastQuery = now;
    }

    public TransactionResponse reconcile(String accountId, String id) {
        if (!enabled || merchant == null || !merchant.matches("[A-Za-z0-9]{8}") || secret == null || secret.isBlank()
                || serverIp == null || !serverIp.matches("[0-9a-fA-F:.]{7,45}"))
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "VNPAY query is not configured.");
        var tx = transactions.findByIdAndAccountId(id, accountId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (!"VNPAY_SANDBOX".equals(tx.getPaymentMethod()) || !"DEPOSIT".equals(tx.getTransactionType()))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        if (!"PENDING".equals(tx.getStatus())) return TransactionResponse.of(tx);
        String date = VnpayQueryProtocol.originalDate(tx.getQrPayload(), merchant);
        if (date == null || tx.getTransactionReference() == null || !tx.getTransactionReference().matches("VNP[0-9a-f]{32}"))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Missing original VNPAY transaction metadata; manual review required.");
        reserve(accountId);
        Map<String,String> response;
        try {
            response = client.query(VnpayQueryProtocol.request(merchant, tx.getTransactionReference(), date,
                    DATE.format(ZonedDateTime.now(ZoneId.of("Asia/Ho_Chi_Minh"))), serverIp, secret));
        } catch (RuntimeException ex) {
            // Do not log signed provider payloads or secrets. Do not guess a final status.
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Chua the tra cuu VNPAY. Giao dich van can xac minh.");
        }
        return settlement.applyQueryResult(accountId, id, response);
    }
}
