package realEstateMarket.identity_service.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import realEstateMarket.identity_service.dto.*;
import realEstateMarket.identity_service.entity.Account;
import realEstateMarket.identity_service.repository.AccountRepository;
import realEstateMarket.identity_service.security.JwtService;
import realEstateMarket.identity_service.service.AuthService;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@CrossOrigin(originPatterns = "*")
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final JwtService jwtService;
    private final AccountRepository accounts;

    @Value("${app.internal-key:landvista-internal-secret-key}")
    private String internalKey;

    private Account current(String authorization) {
        return accounts.findById(jwtService.accountId(authorization))
                .filter(a -> "ACTIVE".equals(a.getStatus()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    private Map publicAccount(Account a) {
        Map result = new HashMap();
        result.put("id", a.getId());
        result.put("email", a.getEmail());
        result.put("phone", a.getPhoneNumber());
        result.put("role", a.getRole());
        result.put("status", a.getStatus());
        result.put("createdAt", a.getCreatedAt());
        return result;
    }

    @GetMapping("/session")
    public Map session(@RequestHeader("Authorization") String authorization) {
        return publicAccount(current(authorization));
    }

    @GetMapping("/accounts")
    public List accounts(@RequestHeader("Authorization") String authorization) {
        if (!"ADMIN".equals(current(authorization).getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        List list = new ArrayList();
        for (Account a : accounts.findAll(Sort.by("createdAt").descending())) {
            list.add(publicAccount(a));
        }
        return list;
    }

    @PatchMapping("/accounts/{id}/status")
    public Map accountStatus(
            @PathVariable String id,
            @RequestParam String status,
            @RequestHeader("Authorization") String token) {
        Account actor = current(token);
        if (!"ADMIN".equals(actor.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        Account target = accounts.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if ("ADMIN".equals(target.getRole())
                || !Set.of("ACTIVE", "LOCKED").contains(target.getStatus())
                || !Set.of("ACTIVE", "LOCKED").contains(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Không thể thay đổi trạng thái tài khoản này.");
        }
        target.setStatus(status);
        return publicAccount(accounts.save(target));
    }

    @PatchMapping("/internal/accounts/{id}/phone")
    public ResponseEntity syncPhone(
            @PathVariable String id,
            @RequestHeader(value = "X-Internal-Key", required = false) String reqInternalKey,
            @RequestBody Map body) {
        if (reqInternalKey == null || !reqInternalKey.equals(internalKey)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Invalid internal key");
        }
        Object phone = body == null ? null : body.get("phoneNumber");
        authService.syncPhoneNumber(id, phone == null ? null : String.valueOf(phone));
        return ResponseEntity.ok().build();
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@RequestBody RegisterRequest request) {
        try {
            return ResponseEntity.ok(authService.register(request));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(AuthResponse.builder().message(e.getMessage()).build());
        }
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestBody LoginRequest request) {
        try {
            return ResponseEntity.ok(authService.login(request));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(AuthResponse.builder().message(e.getMessage()).build());
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<AuthResponse> logout(@RequestBody TokenRefreshRequest request) {
        return ResponseEntity.ok(authService.logout(request.getRefreshToken()));
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refreshToken(@RequestBody TokenRefreshRequest request) {
        try {
            return ResponseEntity.ok(authService.refreshToken(request.getRefreshToken()));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(AuthResponse.builder().message(e.getMessage()).build());
        }
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<AuthResponse> forgotPassword(@RequestBody ForgotPasswordRequest request) {
        try {
            return ResponseEntity.ok(authService.forgotPassword(request.getEmail()));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(AuthResponse.builder().message(e.getMessage()).build());
        }
    }

    @PostMapping("/reset-password")
    public ResponseEntity<AuthResponse> resetPassword(@RequestBody ResetPasswordRequest request) {
        try {
            return ResponseEntity.ok(authService.resetPassword(request.getTokenCode(), request.getNewPassword()));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(AuthResponse.builder().message(e.getMessage()).build());
        }
    }

    @PostMapping("/verify-email")
    public ResponseEntity<AuthResponse> verifyEmail(@RequestBody VerifyEmailRequest request) {
        try {
            return ResponseEntity.ok(authService.verifyEmail(request.getTokenCode()));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(AuthResponse.builder().message(e.getMessage()).build());
        }
    }

    @PostMapping("/change-password")
    public ResponseEntity<AuthResponse> changePassword(
            @RequestHeader("Authorization") String authorization,
            @RequestBody ChangePasswordRequest request) {
        try {
            Account actor = current(authorization);
            return ResponseEntity.ok(authService.changePassword(actor.getId(), request.getCurrentPassword(), request.getNewPassword()));
        } catch (org.springframework.web.server.ResponseStatusException e) {
            throw e;
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(AuthResponse.builder().message(e.getMessage()).build());
        }
    }

    @PostMapping("/change-email")
    public ResponseEntity<AuthResponse> changeEmail(
            @RequestHeader("Authorization") String authorization,
            @RequestBody ChangeEmailRequest request) {
        try {
            Account actor = current(authorization);
            return ResponseEntity.ok(authService.changeEmail(actor.getId(), request));
        } catch (org.springframework.web.server.ResponseStatusException e) {
            throw e;
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(AuthResponse.builder().message(e.getMessage()).build());
        }
    }
}