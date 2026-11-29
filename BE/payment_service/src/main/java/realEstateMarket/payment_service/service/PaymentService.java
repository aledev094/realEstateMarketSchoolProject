package realEstateMarket.payment_service.service;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import realEstateMarket.payment_service.dto.*;
import realEstateMarket.payment_service.entity.*;
import realEstateMarket.payment_service.repository.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.UUID;

@Service @RequiredArgsConstructor
public class PaymentService {
    private final TransactionRepository transactions;
    private final WalletRepository wallets;
    private final VipMembershipRepository memberships;
    private final ApplicationEventPublisher eventPublisher;

    @Value("${app.vip.price:99000}") private BigDecimal vipPrice;
    @Value("${app.vip.duration-days:30}") private long vipDurationDays;
    @Value("${app.qr.expires-minutes:30}") private long qrExpiryMinutes;
    @Value("${profile-service.url:http://localhost:8082}") private String profileServiceUrl = "http://localhost:8082";
    @Value("${app.internal-key:landvista-internal-secret-key}") private String internalKey = "landvista-internal-secret-key";

    @Transactional
    public TransactionResponse createTopup(String accountId, TopupRequest request) {
        return pendingQr(accountId, request.amount(), "DEPOSIT", "Nap tien vao vi DEMO");
    }

    @Transactional
    public TransactionResponse purchaseVip(String accountId, VipPurchaseRequest request) {
        if ("DEMO_QR".equals(request.paymentMethod()))
            return pendingQr(accountId, vipPrice, "VIP_UPGRADE", "Nang cap VIP DEMO");

        Wallet wallet = wallets.lockByAccountId(accountId).orElseThrow(
            () -> new ResponseStatusException(HttpStatus.CONFLICT, "Wallet has insufficient balance"));
        if (wallet.getBalance().compareTo(vipPrice) < 0)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Wallet has insufficient balance");
        wallet.setBalance(wallet.getBalance().subtract(vipPrice));
        wallets.save(wallet);
        Transaction tx = transactions.save(Transaction.builder()
            .accountId(accountId).amount(vipPrice).transactionReference(newReference())
            .transactionType("VIP_UPGRADE").paymentMethod("WALLET")
            .description("Upgrade VIP using demo wallet").status("SUCCESS")
            .completedAt(LocalDateTime.now()).build());
        extendMembership(accountId);
        emit(tx, "VIP_UPGRADED", "Nang cap VIP thanh cong", "Tai khoan da duoc nang cap VIP (demo)");
        return TransactionResponse.of(tx);
    }

    @Transactional(readOnly=true)
    public Page<TransactionResponse> history(String accountId,int page,int size) {
        if (page < 0 || size < 1 || size > 100)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"page >= 0 and size 1..100 required");
        return transactions.findByAccountIdOrderByCreatedAtDesc(accountId,PageRequest.of(page,size))
            .map(TransactionResponse::of);
    }

    @Transactional(readOnly=true)
    public TransactionResponse getOwned(String accountId,String id) {
        return TransactionResponse.of(transactions.findByIdAndAccountId(id,accountId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,"Transaction not found")));
    }

    @Transactional(readOnly=true)
    public BigDecimal balance(String accountId) {
        return wallets.findByAccountId(accountId).map(Wallet::getBalance).orElse(BigDecimal.ZERO);
    }

    @Transactional(readOnly=true)
    public VipResponse vipStatus(String accountId) {
        return memberships.findByAccountId(accountId)
            .map(v -> new VipResponse(v.getExpiresAt().isAfter(LocalDateTime.now()),v.getStartedAt(),v.getExpiresAt(),
                v.getExpiresAt().isAfter(LocalDateTime.now()) ? (v.getPlanCode()==null?"VIP":v.getPlanCode()) : "FREE",v.getPriorityUntil()))
            .orElse(new VipResponse(false,null,null));
    }

    @Transactional
    public TransactionResponse purchasePlan(String accountId, PlanPurchaseRequest request) {
        AccountPlan plan=AccountPlan.find(request.planCode());
        Wallet wallet=wallets.lockByAccountId(accountId).orElseThrow(()->new ResponseStatusException(HttpStatus.CONFLICT,"Số dư ví không đủ để mua gói."));
        String reference="PLAN-"+request.requestId();
        var previous=transactions.findByTransactionReference(reference).orElse(null);
        if(previous!=null){
            if(!previous.getAccountId().equals(accountId)||!plan.code().equals(previous.getPlanCode()))
                throw new ResponseStatusException(HttpStatus.CONFLICT,"Mã giao dịch đã được sử dụng.");
            return TransactionResponse.of(previous);
        }
        if(wallet.getBalance().compareTo(plan.price())<0)throw new ResponseStatusException(HttpStatus.CONFLICT,"Số dư ví không đủ để mua gói.");
        LocalDateTime now=LocalDateTime.now();
        var member=memberships.lockByAccountId(accountId).orElseGet(()->VipMembership.builder().accountId(accountId).startedAt(now).expiresAt(now).build());
        var ranks=java.util.Map.of("FREE",0,"VIP",0,"SILVER",1,"GOLD",2,"DIAMOND",3);
        if(member.getExpiresAt().isAfter(now)&&ranks.getOrDefault(member.getPlanCode()==null?"VIP":member.getPlanCode(),0)>ranks.get(plan.code()))
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Không thể hạ hạng khi gói hiện tại còn hiệu lực.");
        boolean renew=plan.code().equals(member.getPlanCode())&&member.getExpiresAt().isAfter(now);
        member.setExpiresAt((renew?member.getExpiresAt():now).plusMonths(plan.durationMonths()));
        if(!renew)member.setStartedAt(now);
        member.setPlanCode(plan.code()); member.setPriorityUntil(now.plusDays(plan.priorityDays()));
        wallet.setBalance(wallet.getBalance().subtract(plan.price()));wallets.save(wallet);memberships.save(member);
        var tx=transactions.save(Transaction.builder().accountId(accountId).amount(plan.price()).planCode(plan.code())
            .transactionReference(reference).transactionType("VIP_UPGRADE").paymentMethod("WALLET")
            .description(plan.name()).status("SUCCESS").completedAt(now).build());
        emit(tx,"VIP_UPGRADED","Nâng cấp tài khoản thành công",plan.name()+" đã được kích hoạt.");
        syncProfileTier(accountId, plan);
        return TransactionResponse.of(tx);
    }

    private void syncProfileTier(String accountId, AccountPlan plan) {
        if (accountId == null || internalKey == null || internalKey.isBlank()) return;
        int maxPosts = switch (plan.code()) {
            case "SILVER" -> 10;
            case "GOLD" -> 25;
            case "DIAMOND" -> 50;
            default -> 5;
        };
        int durationDays = plan.durationMonths() * 30;
        try {
            org.springframework.web.client.RestClient.create(profileServiceUrl)
                    .post()
                    .uri("/internal/profiles/account/{accountId}/tier", accountId)
                    .header("X-Internal-Key", internalKey)
                    .body(java.util.Map.of(
                            "accountTier", plan.code(),
                            "maxPostLimit", maxPosts,
                            "postDurationDays", durationDays
                    ))
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception ignored) {
            // Best-effort sync (e.g. offline/unit test)
        }
    }

    @Transactional
    public TransactionResponse confirmOwnedDemo(String accountId, String id) {
        Transaction owned = transactions.findByIdAndAccountId(id, accountId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy giao dịch."));
        return confirmDemo(owned.getId());
    }

    @Transactional
    public TransactionResponse confirmDemo(String id) {
        Transaction tx = transactions.lockById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,"Transaction not found"));
        if ("SUCCESS".equals(tx.getStatus())) return TransactionResponse.of(tx); // idempotent
        if (!"PENDING".equals(tx.getStatus()) || !"DEMO_QR".equals(tx.getPaymentMethod()))
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Only pending QR transactions can be confirmed");
        if (tx.getExpiresAt() != null && !LocalDateTime.now().isBefore(tx.getExpiresAt()))
            throw new ResponseStatusException(HttpStatus.CONFLICT,"QR has expired. Create a new payment.");

        if ("DEPOSIT".equals(tx.getTransactionType())) {
            Wallet wallet = wallets.lockByAccountId(tx.getAccountId()).orElseGet(() ->
                Wallet.builder().accountId(tx.getAccountId()).balance(BigDecimal.ZERO).build());
            wallet.setBalance(wallet.getBalance().add(tx.getAmount()));
            wallets.save(wallet);
            emit(tx,"PAYMENT_SUCCESS","Nap tien thanh cong","Vi demo da duoc cong "+tx.getAmount()+" VND");
        } else if ("VIP_UPGRADE".equals(tx.getTransactionType())) {
            extendMembership(tx.getAccountId());
            emit(tx,"VIP_UPGRADED","Nang cap VIP thanh cong","Goi VIP demo da duoc kich hoat");
        } else {
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Unsupported transaction type");
        }
        tx.setStatus("SUCCESS");
        tx.setCompletedAt(LocalDateTime.now());
        return TransactionResponse.of(transactions.save(tx));
    }

    @Transactional
    public TransactionResponse chargePostFee(PostFeeRequest request) {
        // The caller MUST supply a stable idempotencyKey to prevent double charging.
        String reference = "POST-" + request.idempotencyKey();
        Transaction existing = transactions.findByTransactionReference(reference).orElse(null);
        if (existing != null) {
            if (!existing.getAccountId().equals(request.accountId()) ||
                existing.getAmount().compareTo(request.amount()) != 0)
                throw new ResponseStatusException(HttpStatus.CONFLICT,"Idempotency key already used");
            return TransactionResponse.of(existing);
        }
        Wallet wallet = wallets.lockByAccountId(request.accountId()).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.CONFLICT,"Wallet has insufficient balance"));
        if (wallet.getBalance().compareTo(request.amount()) < 0)
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Wallet has insufficient balance");
        wallet.setBalance(wallet.getBalance().subtract(request.amount()));
        wallets.save(wallet);
        Transaction tx = transactions.save(Transaction.builder().accountId(request.accountId())
            .amount(request.amount()).transactionReference(reference).transactionType("POST_FEE")
            .paymentMethod("WALLET").description(request.description()).status("SUCCESS")
            .completedAt(LocalDateTime.now()).build());
        emit(tx,"PAYMENT_SUCCESS","Thanh toan phi dang bai","Da thanh toan phi dang bai demo");
        return TransactionResponse.of(tx);
    }

    private TransactionResponse pendingQr(String accountId, BigDecimal amount, String type, String description) {
        String reference = newReference();
        String payload = "REAL_ESTATE_DEMO|REF="+reference+"|AMOUNT="+amount.toPlainString()
            +"|CURRENCY=VND|TYPE="+type+"|NOTE=NOT_REAL_PAYMENT";
        Transaction tx = transactions.save(Transaction.builder()
            .accountId(accountId).amount(amount).transactionReference(reference).transactionType(type)
            .paymentMethod("DEMO_QR").description(description).status("PENDING")
            .qrPayload(payload).expiresAt(LocalDateTime.now().plusMinutes(qrExpiryMinutes)).build());
        return TransactionResponse.of(tx);
    }

    private void extendMembership(String accountId) {
        LocalDateTime now=LocalDateTime.now();
        VipMembership v=memberships.lockByAccountId(accountId).orElseGet(() ->
            VipMembership.builder().accountId(accountId).startedAt(now).expiresAt(now).build());
        LocalDateTime start = v.getExpiresAt().isAfter(now) ? v.getExpiresAt() : now;
        v.setExpiresAt(start.plusDays(vipDurationDays));
        v.setPlanCode("VIP");
        v.setPriorityUntil(null);
        memberships.save(v);
    }

    private String newReference() { return "REM-"+UUID.randomUUID().toString().replace("-","").toUpperCase(Locale.ROOT); }
    private void emit(Transaction tx,String type,String title,String message) {
        eventPublisher.publishEvent(new PaymentEvent(tx.getAccountId(),title,message,tx.getId(),type));
    }
}
