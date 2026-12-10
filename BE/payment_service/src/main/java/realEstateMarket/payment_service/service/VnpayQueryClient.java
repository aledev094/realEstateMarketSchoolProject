package realEstateMarket.payment_service.service;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class VnpayQueryClient {
    private final RestClient client;
    public VnpayQueryClient() {
        var factory = new JdkClientHttpRequestFactory(HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5)).followRedirects(HttpClient.Redirect.NEVER).build());
        factory.setReadTimeout(Duration.ofSeconds(10));
        client = RestClient.builder().requestFactory(factory).build();
    }
    public Map<String,String> query(Map<String,String> request) {
        Map<?,?> raw = client.post().uri(VnpayQueryProtocol.QUERY_URL)
                .contentType(MediaType.APPLICATION_JSON).accept(MediaType.APPLICATION_JSON)
                .body(request).retrieve().body(Map.class);
        if (raw == null || raw.size() > 40) throw new IllegalArgumentException("Invalid provider response");
        var result = new LinkedHashMap<String,String>();
        raw.forEach((key, value) -> {
            if (!(key instanceof String name) || !name.startsWith("vnp_")) return;
            if (value == null) return;
            if (!(value instanceof String || value instanceof Integer || value instanceof Long || value instanceof java.math.BigInteger))
                throw new IllegalArgumentException("Invalid provider field");
            String text = value.toString();
            if (name.length() > 60 || text.length() > 1000) throw new IllegalArgumentException("Invalid provider field");
            result.put(name, text);
        });
        return result;
    }
}
