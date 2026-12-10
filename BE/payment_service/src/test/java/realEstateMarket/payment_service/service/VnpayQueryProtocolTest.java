package realEstateMarket.payment_service.service;

import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class VnpayQueryProtocolTest {
    static final String SECRET = "unit-test-only-secret";
    static final String REF = "VNP0123456789abcdef0123456789abcdef";
    static final String MERCHANT = "TEST1234";
    static final String DATE = "20261211025000";
    static Map<String,String> response() {
        var p = new HashMap<String,String>();
        p.put("vnp_ResponseId", "RESP001"); p.put("vnp_Command", "querydr");
        p.put("vnp_ResponseCode", "00"); p.put("vnp_Message", "Success");
        p.put("vnp_TmnCode", MERCHANT); p.put("vnp_TxnRef", REF); p.put("vnp_Amount", "2000000");
        p.put("vnp_BankCode", "NCB"); p.put("vnp_PayDate", "20261211025100"); p.put("vnp_TransactionNo", "123456789");
        p.put("vnp_TransactionType", "01"); p.put("vnp_TransactionStatus", "00"); p.put("vnp_OrderInfo", "Tra cuu giao dich");
        p.put("vnp_SecureHash", "643a9a563e097d8dc42aaebd2388958742ab59514bdd1413c8c9ef6e10410714dc1f350151a86c6553a368e9b579511273e7050d51fa7b11ec74acbbd5a3ae28");
        return p;
    }
    static Map<String,String> resign(Map<String,String> p) {
        p.put("vnp_SecureHash", VnpayQueryProtocol.signResponse(p, SECRET));
        return p;
    }
    @Test void verifiesIndependentFixtureAndRejectsTampering() {
        var p = response();
        assertTrue(VnpayQueryProtocol.verify(p,SECRET));
        p.put("vnp_Amount","2000001");
        assertFalse(VnpayQueryProtocol.verify(p,SECRET));
    }
    @Test void requestUsesOriginalTransactionDateAndFreshRequestId() {
        var a=VnpayQueryProtocol.request(MERCHANT,REF,DATE,"20261211030000","127.0.0.1",SECRET);
        var b=VnpayQueryProtocol.request(MERCHANT,REF,DATE,"20261211030000","127.0.0.1",SECRET);
        assertEquals("querydr",a.get("vnp_Command"));
        assertEquals(DATE,a.get("vnp_TransactionDate"));
        assertEquals(32,a.get("vnp_RequestId").length());
        assertNotEquals(a.get("vnp_RequestId"),b.get("vnp_RequestId"));
        assertEquals(128,a.get("vnp_SecureHash").length());
        assertFalse(a.containsValue(SECRET));
    }
    @Test void metadataIsBoundToOriginalMerchant() {
        var metadata=VnpayQueryProtocol.metadata(MERCHANT,DATE);
        assertEquals(DATE,VnpayQueryProtocol.originalDate(metadata,MERCHANT));
        assertNull(VnpayQueryProtocol.originalDate(metadata,"TEST1235"));
        assertNull(VnpayQueryProtocol.originalDate(null,MERCHANT));
    }
}
