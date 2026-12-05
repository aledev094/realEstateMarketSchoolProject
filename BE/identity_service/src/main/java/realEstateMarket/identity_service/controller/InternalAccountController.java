package realEstateMarket.identity_service.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import realEstateMarket.identity_service.entity.Account;
import realEstateMarket.identity_service.repository.AccountRepository;
import realEstateMarket.identity_service.service.AuthService;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/internal/accounts")
@RequiredArgsConstructor
public class InternalAccountController {

    private final AccountRepository accountRepository;
    private final AuthService authService;

    @Value("${app.internal-key:landvista-internal-secret-key}")
    private String internalKey;

    private void requireInternalKey(String providedKey) {
        if (internalKey == null || internalKey.isBlank() || providedKey == null
                || !MessageDigest.isEqual(internalKey.getBytes(StandardCharsets.UTF_8), providedKey.getBytes(StandardCharsets.UTF_8))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Invalid internal key");
        }
    }

    @PatchMapping("/{id}/role")
    public Map<String, Object> updateRole(
            @PathVariable String id,
            @RequestParam String role,
            @RequestHeader(value = "X-Internal-Key", required = false) String providedKey) {
        requireInternalKey(providedKey);
        if (!Set.of("BUYER", "SELLER").contains(role)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Role không hợp lệ.");
        }
        Account account = accountRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản."));
        if (!"ADMIN".equals(account.getRole())) {
            account.setRole(role);
            account = accountRepository.save(account);
        }
        return Map.of("id", account.getId(), "role", account.getRole(), "status", account.getStatus());
    }

    @PatchMapping("/{id}/phone")
    public Map<String, Object> syncPhone(
            @PathVariable String id,
            @RequestHeader(value = "X-Internal-Key", required = false) String providedKey,
            @RequestBody Map<String, Object> body) {
        requireInternalKey(providedKey);
        Object phone = body == null ? null : body.get("phoneNumber");
        authService.syncPhoneNumber(id, phone == null ? null : String.valueOf(phone));
        return Map.of("id", id, "synced", true);
    }
}
