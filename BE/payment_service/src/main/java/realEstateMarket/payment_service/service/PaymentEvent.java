package realEstateMarket.payment_service.service;

public record PaymentEvent(String accountId, String title, String message, String transactionId,
                           String type) {}
