package realEstateMarket.property_service.controller;

import java.net.URI;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriComponentsBuilder;
import realEstateMarket.property_service.client.AccountSessionClient;

@RestController
@RequestMapping("/api/properties/location")
public class LocationController {
    private final AccountSessionClient accounts;
    private final RestClient client;
    private final Map<String,List<Map<String,Object>>> cache = new LinkedHashMap<>();
    private long lastCall = 0;
    @Value("${LANDVISTA_GEOCODE_URL:https://nominatim.openstreetmap.org/search}") private String geocodeUrl;
    public LocationController(AccountSessionClient accounts) {
        this.accounts=accounts;
        var factory=new JdkClientHttpRequestFactory(HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build());
        factory.setReadTimeout(Duration.ofSeconds(8));
        this.client=RestClient.builder().requestFactory(factory).build();
    }
    @GetMapping("/search")
    public List<Map<String,Object>> search(@RequestHeader(value="Authorization",required=false) String auth,@RequestParam String address) {
        accounts.requireAccountId(auth);
        String query=address.trim().replaceAll("\\s+", " ");
        if(query.length()<5 || query.length()>300) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Địa chỉ phải dài 5–300 ký tự.");
        return lookup(query);
    }
    private synchronized List<Map<String,Object>> lookup(String query) {
        String key=query.toLowerCase(Locale.ROOT);
        if(cache.containsKey(key))return cache.get(key);
        long now=System.currentTimeMillis();
        if(now-lastCall<1100)throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,"Vui lòng thử tìm lại sau vài giây.");
        lastCall=now;
        try {
            URI uri=UriComponentsBuilder.fromUriString(geocodeUrl).queryParam("q",query).queryParam("format","jsonv2").queryParam("countrycodes","vn").queryParam("limit",5).queryParam("accept-language","vi").build().encode().toUri();
            List<?> raw=client.get().uri(uri).header("User-Agent","LandVista-University-Demo/2.0 (SGU classroom project)").retrieve().body(List.class);
            List<Map<String,Object>> result=new ArrayList<>();
            if(raw!=null)for(Object entry:raw){
                if(!(entry instanceof Map<?,?> m))continue;
                double lat=Double.parseDouble(String.valueOf(m.get("lat"))),lon=Double.parseDouble(String.valueOf(m.get("lon")));
                if(Double.isFinite(lat)&&Double.isFinite(lon)&&lat>=-90&&lat<=90&&lon>=-180&&lon<=180)
                    result.add(Map.of("latitude",lat,"longitude",lon,"label",String.valueOf(m.get("display_name"))));
            }
            if(cache.size()>=200)cache.remove(cache.keySet().iterator().next());
            cache.put(key,List.copyOf(result));return result;
        }catch(Exception e){throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Không tìm được vị trí lúc này. Hãy chọn ghim thủ công hoặc nhập tọa độ.");}
    }
}
