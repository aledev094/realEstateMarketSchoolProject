package realEstateMarket.payment_service;

import org.junit.jupiter.api.Test;
import realEstateMarket.payment_service.service.VnpayProtocol;
import java.util.HashMap;
import java.util.Map;
import static org.junit.jupiter.api.Assertions.*;

class VnpayProtocolTest {
    @Test void canonicalEncodingAndIndependentHmacVector() {
        var data = new HashMap<>(Map.of("vnp_TxnRef", "VNPtest", "vnp_Amount", "2000000",
                "vnp_OrderInfo", "Nap tien + LandVista", "vnp_SecureHash", "ignored", "vnp_BankCode", ""));
        String expected = "762fc2470c24e8ad7bd19a501ad7be0258af57f80896c06e1adf8a4596c04c9bc7762c04677646535298f64e1f9a110f0cf19a0388c1d50b6e7adf46c8683127";
        assertEquals("vnp_Amount=2000000&vnp_OrderInfo=Nap+tien+%2B+LandVista&vnp_TxnRef=VNPtest", VnpayProtocol.canonical(data));
        assertEquals(expected, VnpayProtocol.sign(data,"unit-test-only-secret"));
        data.put("vnp_SecureHash",expected);
        assertTrue(VnpayProtocol.verify(data,"unit-test-only-secret"));
        data.put("vnp_Amount","2000001");
        assertFalse(VnpayProtocol.verify(data,"unit-test-only-secret"));
    }
}
