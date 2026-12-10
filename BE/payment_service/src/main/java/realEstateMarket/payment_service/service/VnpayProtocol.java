package realEstateMarket.payment_service.service;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/** VNPAY PAY v2.1.0 canonical encoding and HMAC-SHA512. No network I/O. */
public final class VnpayProtocol {
    public static final String SANDBOX_PAY_URL = "https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html";
    private VnpayProtocol() {}

    public static String canonical(Map<String, String> params) {
        return new TreeMap<>(params).entrySet().stream()
                .filter(e -> e.getKey().startsWith("vnp_"))
                .filter(e -> !"vnp_SecureHash".equals(e.getKey()) && !"vnp_SecureHashType".equals(e.getKey()))
                .filter(e -> e.getValue() != null && !e.getValue().isEmpty())
                .map(e -> encode(e.getKey()) + "=" + encode(e.getValue()))
                .collect(Collectors.joining("&"));
    }

    private static String encode(String s) { return URLEncoder.encode(s, StandardCharsets.UTF_8); }

    public static String sign(Map<String, String> params, String secret) {
        if (secret == null || secret.isBlank()) throw new IllegalArgumentException("Missing VNPAY secret");
        try {
            Mac mac = Mac.getInstance("HmacSHA512");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA512"));
            return HexFormat.of().formatHex(mac.doFinal(canonical(params).getBytes(StandardCharsets.UTF_8)));
        } catch (java.security.GeneralSecurityException e) {
            throw new IllegalStateException("VNPAY signing unavailable", e);
        }
    }

    public static boolean verify(Map<String, String> params, String secret) {
        String hash = params.get("vnp_SecureHash");
        if (hash == null || !hash.matches("[0-9a-fA-F]{128}")) return false;
        return MessageDigest.isEqual(HexFormat.of().parseHex(sign(params, secret)), HexFormat.of().parseHex(hash));
    }

    public static String checkoutUrl(Map<String, String> params, String secret) {
        return SANDBOX_PAY_URL + "?" + canonical(params) + "&vnp_SecureHash=" + sign(params, secret);
    }
}
