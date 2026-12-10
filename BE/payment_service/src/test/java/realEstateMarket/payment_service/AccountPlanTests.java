package realEstateMarket.payment_service;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.web.server.ResponseStatusException;
import realEstateMarket.payment_service.dto.*;
import realEstateMarket.payment_service.entity.*;
import realEstateMarket.payment_service.repository.*;
import realEstateMarket.payment_service.service.PaymentService;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
class AccountPlanTests {
    final TransactionRepository transactions=mock(TransactionRepository.class);
    final WalletRepository wallets=mock(WalletRepository.class);
    final VipMembershipRepository memberships=mock(VipMembershipRepository.class);
    final PaymentService service=new PaymentService(transactions,wallets,memberships,mock(ApplicationEventPublisher.class));
    @Test void eachPlanChargesServerPriceAndPersistsCorrectTierAndDurationOnce() {
        assertEquals(List.of(new BigDecimal("100000"),new BigDecimal("200000"),new BigDecimal("500000")),AccountPlan.all().stream().map(AccountPlan::price).toList());
        for(var plan:AccountPlan.all()) {
            String account=plan.code();var wallet=Wallet.builder().accountId(account).balance(new BigDecimal("1000000")).build();
            when(wallets.lockByAccountId(account)).thenReturn(Optional.of(wallet));
            doAnswer(inv->{Transaction tx=inv.getArgument(0);tx.setId(account);return tx;}).when(transactions).save(any());
            var request=new PlanPurchaseRequest(plan.code(),UUID.randomUUID().toString());
            var response=service.purchasePlan(account,request);
            assertEquals("SUCCESS",response.status());assertEquals(0,response.amount().compareTo(plan.price()));
            assertEquals(0,wallet.getBalance().compareTo(new BigDecimal("1000000").subtract(plan.price())));
            var transactionCapture=org.mockito.ArgumentCaptor.forClass(Transaction.class);
            verify(transactions,atLeastOnce()).save(transactionCapture.capture());
            var capture=org.mockito.ArgumentCaptor.forClass(VipMembership.class);verify(memberships,atLeastOnce()).save(capture.capture());
            var member=capture.getValue();assertEquals(plan.code(),member.getPlanCode());
            assertEquals(member.getStartedAt().plusMonths(plan.durationMonths()),member.getExpiresAt());
            assertEquals(member.getStartedAt().plusDays(plan.priorityDays()),member.getPriorityUntil());
            var saved=transactionCapture.getValue();
            when(transactions.findByTransactionReference(saved.getTransactionReference())).thenReturn(Optional.of(saved));
            service.purchasePlan(account,request);verify(wallets,times(1)).save(wallet);
        }
    }
    @Test void insufficientBalanceOrInvalidPlanNeverGrantsMembership() {
        when(wallets.lockByAccountId("buyer")).thenReturn(Optional.of(Wallet.builder().accountId("buyer").balance(BigDecimal.ZERO).build()));
        assertThrows(ResponseStatusException.class,()->service.purchasePlan("buyer",new PlanPurchaseRequest("DIAMOND",UUID.randomUUID().toString())));
        assertThrows(ResponseStatusException.class,()->service.purchasePlan("buyer",new PlanPurchaseRequest("FAKE",UUID.randomUUID().toString())));
        verify(memberships,never()).save(any());verify(wallets,never()).save(any());verify(transactions,never()).save(any());
    }
    @Test void activeDiamondCannotBeDowngradedAndExpiredPlanReturnsFree() {
        var now=LocalDateTime.now();var member=VipMembership.builder().accountId("buyer").planCode("DIAMOND").startedAt(now).expiresAt(now.plusMonths(6)).build();
        when(wallets.lockByAccountId("buyer")).thenReturn(Optional.of(Wallet.builder().accountId("buyer").balance(new BigDecimal("1000000")).build()));
        when(memberships.lockByAccountId("buyer")).thenReturn(Optional.of(member));
        assertThrows(ResponseStatusException.class,()->service.purchasePlan("buyer",new PlanPurchaseRequest("SILVER",UUID.randomUUID().toString())));
        verify(wallets,never()).save(any());
        member.setExpiresAt(now.minusDays(1));when(memberships.findByAccountId("buyer")).thenReturn(Optional.of(member));
        assertFalse(service.vipStatus("buyer").active());assertEquals("FREE",service.vipStatus("buyer").planCode());
    }
}
