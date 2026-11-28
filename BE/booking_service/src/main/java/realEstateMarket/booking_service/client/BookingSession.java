package realEstateMarket.booking_service.client;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
@Component public class BookingSession {
 private final RestClient client;
 public BookingSession(@Value("${identity-service.url:http://localhost:8081}")String url){client=RestClient.create(url);}
 public String account(String token){
  if(token==null||!token.startsWith("Bearer "))throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
  try{var account=client.get().uri("/api/auth/session").header("Authorization",token).retrieve().body(java.util.Map.class);
   if(account!=null&&account.get("id") instanceof String id&&!id.isBlank())return id;
  }catch(Exception ignored){}
  throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Vui lòng đăng nhập lại.");
 }
}
