package realEstateMarket.payment_service.service;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/** VNPAY querydr uses an ordered pipe-separated signature, not the PAY/IPN URL signature. */
public final class VnpayQueryProtocol {
    public static final String QUERY_URL = "https://sandbox.vnpayment.vn/merchant_webapi/api/transaction";
    private static final String[] REQUEST = {"vnp_RequestId", "vnp_Version", "vnp_Command", "vnp_TmnCode",
            "vnp_TxnRef", "vnp_TransactionDate", "vnp_CreateDate", "vnp_IpAddr", "vnp_OrderInfo"};
    private static final String[] RESPONSE = {"vnp_ResponseId", "vnp_Command", "vnp_ResponseCode", "vnp_Message",
            "vnp_TmnCode", "vnp_TxnRef", "vnp_Amount", "vnp_BankCode", "vnp_PayDate", "vnp_TransactionNo",
            "vnp_TransactionType", "vnp_TransactionStatus", "vnp_OrderInfo", "vnp_PromotionCode", "vnp_PromotionAmount"};
    private VnpayQueryProtocol() {}

    public static Map<String,String> request(String merchant, String reference, String originalDate,
            String queryDate, String serverIp, String secret) {
        var fields = new LinkedHashMap<String,String>();
        fields.put("vnp_RequestId", UUID.randomUUID().toString().replace("-", ""));
        fields.put("vnp_Version", "2.1.0");
        fields.put("vnp_Command", "querydr");
        fields.put("vnp_TmnCode", merchant);
        fields.put("vnp_TxnRef", reference);
        fields.put("vnp_TransactionDate", originalDate);
        fields.put("vnp_CreateDate", queryDate);
        fields.put("vnp_IpAddr", serverIp);
        fields.put("vnp_OrderInfo", "Tra cuu giao dich LandVista " + reference);
        fields.put("vnp_SecureHash", signature(fields, REQUEST, secret));
        return fields;
    }

    private static String signature(Map<String,String> fields, String[] keys, String secret) {
        if (secret == null || secret.isBlank()) throw new IllegalArgumentException("Missing VNPAY secret");
        String[] values = new String[keys.length];
        for (int i = 0; i < keys.length; i++) {
            values[i] = Objects.toString(fields.get(keys[i]), "");
            // Do not accept ambiguous pipe-delimited field boundaries.
            if (values[i].contains("|") || values[i].length() > 1000) throw new IllegalArgumentException("Invalid query field");
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA512");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA512"));
            return HexFormat.of().formatHex(mac.doFinal(String.join("|", values).getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) { throw new IllegalStateException("VNPAY signing unavailable", e); }
    }

    public static boolean verify(Map<String,String> response, String secret) {
        if (response == null) return false;
        String hash = response.get("vnp_SecureHash");
        if (hash == null || !hash.matches("[0-9a-fA-F]{128}")) return false;
        try {
            return MessageDigest.isEqual(HexFormat.of().parseHex(signature(response, RESPONSE, secret)),
                    HexFormat.of().parseHex(hash));
        } catch (IllegalArgumentException e) { return false; }
    }

    // Used in deterministic fixtures and signature verification; never exposed as an HTTP endpoint.
    static String signResponse(Map<String,String> response, String secret) {
        return signature(response, RESPONSE, secret);
    }

    // Preserve the exact GMT+7 timestamp originally sent to VNPay without a schema migration.
    // The existing qr_payload column is unused by VNPay; this value is internal metadata, not a QR.
    public static String metadata(String merchant, String date) { return "VNPAY_QUERY:" + merchant + ":" + date; }
    public static String originalDate(String metadata, String merchant) {
        if (metadata == null || merchant == null || !merchant.matches("[A-Za-z0-9]{8}")) return null;
        String prefix = "VNPAY_QUERY:" + merchant + ":";
        if (!metadata.startsWith(prefix)) return null;
        String date = metadata.substring(prefix.length());
        return date.matches("[0-9]{14}") ? date : null;
    }
}
