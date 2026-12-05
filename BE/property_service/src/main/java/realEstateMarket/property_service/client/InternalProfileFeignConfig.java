package realEstateMarket.property_service.client;

import feign.RequestInterceptor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;

public class InternalProfileFeignConfig {
    @Bean
    public RequestInterceptor internalProfileKeyInterceptor(
            @Value("${app.internal-key:landvista-internal-secret-key}") String internalKey) {
        return template -> template.header("X-Internal-Key", internalKey);
    }
}
