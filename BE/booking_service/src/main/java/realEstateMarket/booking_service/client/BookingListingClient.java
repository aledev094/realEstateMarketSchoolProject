package realEstateMarket.booking_service.client;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
@Component public class BookingListingClient {
 private final RestClient sales,demands;
 public BookingListingClient(@Value("${property-service.url:http://localhost:8083}")String propertyUrl,@Value("${demand-service.url:http://localhost:8084}")String demandUrl){sales=RestClient.create(propertyUrl);demands=RestClient.create(demandUrl);}
 public void validate(String propertyId,String demandId,String recipient){
  boolean sale=propertyId!=null&&!propertyId.isBlank(),demand=demandId!=null&&!demandId.isBlank();
  if(sale==demand)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Chọn đúng một bài đăng để đặt lịch.");
  java.util.Map row;
  try{row=(sale?sales:demands).get().uri(sale?"/api/properties/{id}":"/api/demands/{id}",sale?propertyId:demandId).retrieve().body(java.util.Map.class);}
  catch(Exception e){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Không tải được bài đăng.");}
  if(row==null||!recipient.equals(row.get("profileId")))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Người nhận không phải chủ bài đăng.");
  if(!(sale?"AVAILABLE":"ACTIVE").equals(row.get("status")))throw new ResponseStatusException(HttpStatus.CONFLICT,"Bài đăng đã đóng hoặc chưa được duyệt.");
  if(row.get("expiresAt") instanceof String expires&&java.time.LocalDateTime.parse(expires).isBefore(java.time.LocalDateTime.now()))throw new ResponseStatusException(HttpStatus.CONFLICT,"Bài đăng đã hết hạn.");
 }
}
