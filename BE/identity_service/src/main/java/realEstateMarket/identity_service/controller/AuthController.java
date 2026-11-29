package realEstateMarket.identity_service.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import realEstateMarket.identity_service.dto.*;
import realEstateMarket.identity_service.service.AuthService;

@CrossOrigin(originPatterns = "*")
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final realEstateMarket.identity_service.security.JwtService jwtService;
    private final realEstateMarket.identity_service.repository.AccountRepository accounts;

    private realEstateMarket.identity_service.entity.Account current(String authorization) {
        return accounts.findById(jwtService.accountId(authorization)).filter(a -> !"LOCKED".equals(a.getStatus()))
            .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.UNAUTHORIZED));
    }
    private java.util.Map<String,Object> publicAccount(realEstateMarket.identity_service.entity.Account a) {
        var result = new java.util.HashMap<String,Object>();
        result.put("id",a.getId()); result.put("email",a.getEmail()); result.put("phone",a.getPhoneNumber());
        result.put("role",a.getRole()); result.put("status",a.getStatus()); result.put("createdAt",a.getCreatedAt());
        return result;
    }
    @GetMapping("/session")
    public java.util.Map<String,Object> session(@RequestHeader("Authorization") String authorization) { return publicAccount(current(authorization)); }
    @GetMapping("/accounts")
    public java.util.List<java.util.Map<String,Object>> accounts(@RequestHeader("Authorization") String authorization) {
        if (!"ADMIN".equals(current(authorization).getRole())) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN);
        return accounts.findAll(org.springframework.data.domain.Sort.by("createdAt").descending()).stream().map(this::publicAccount).toList();
    }

    @PatchMapping("/accounts/{id}/status")
    public java.util.Map<String,Object> accountStatus(@PathVariable String id, @RequestParam String status, @RequestHeader("Authorization") String token) {
        var actor = current(token);
        if (!"ADMIN".equals(actor.getRole())) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN);
        var target = accounts.findById(id).orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND));
        if ("ADMIN".equals(target.getRole()) || !java.util.Set.of("ACTIVE","LOCKED").contains(target.getStatus()) || !java.util.Set.of("ACTIVE","LOCKED").contains(status)) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST, "Không thể thay đổi trạng thái tài khoản này.");
        target.setStatus(status); return publicAccount(accounts.save(target));
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@RequestBody RegisterRequest request) {
        try {
            return ResponseEntity.ok(authService.register(request));
        } catch (RuntimeException e) {
            // Thay thế new AuthResponse bằng Builder để tránh lỗi constructor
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
            // Thay request.getToken() thành request.getTokenCode()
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
            var actor = current(authorization);
            return ResponseEntity.ok(authService.changePassword(actor.getId(), request.getCurrentPassword(), request.getNewPassword()));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(AuthResponse.builder().message(e.getMessage()).build());
        }
    }

    @PostMapping("/change-email")
    public ResponseEntity<AuthResponse> changeEmail(@RequestBody ChangeEmailRequest request) {
        try {
            return ResponseEntity.ok(authService.changeEmail(request));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(AuthResponse.builder().message(e.getMessage()).build());
        }
    }
}