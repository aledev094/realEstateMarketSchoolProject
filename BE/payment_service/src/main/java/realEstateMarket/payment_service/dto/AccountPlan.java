package realEstateMarket.payment_service.dto;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
public record AccountPlan(String code,String name,BigDecimal price,int durationMonths,int priorityDays) {
    public static List<AccountPlan> all() { return List.of(
        new AccountPlan("SILVER","Gói Bạc",new BigDecimal("100000"),1,7),
        new AccountPlan("GOLD","Gói Vàng",new BigDecimal("200000"),3,30),
        new AccountPlan("DIAMOND","Gói Kim cương",new BigDecimal("500000"),6,60)); }
    public static AccountPlan find(String code) { return all().stream().filter(p->p.code().equals(code)).findFirst()
        .orElseThrow(()->new ResponseStatusException(HttpStatus.BAD_REQUEST,"Gói không hợp lệ.")); }
}
