package realEstateMarket.profile_service.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import realEstateMarket.profile_service.dto.request.ProfileCreationRequest;
import realEstateMarket.profile_service.dto.request.ProfileUpdateRequest;
import realEstateMarket.profile_service.dto.response.ProfileResponse;
import realEstateMarket.profile_service.dto.response.PublicProfileResponse;
import realEstateMarket.profile_service.entity.Profile;
import realEstateMarket.profile_service.repository.ProfileRepository;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class ProfileService {

    private final ProfileRepository profileRepository;
    private final RestClient restClient = RestClient.create();

    @Value("${identity-service.url:http://localhost:8081}")
    private String identityServiceUrl;

    @Value("${app.internal-key:landvista-internal-secret-key}")
    private String internalKey;

    @Transactional
    public ProfileResponse createProfile(ProfileCreationRequest request) {
        if (request.getAccountId() == null || request.getAccountId().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "accountId không được để trống.");
        }
        if (profileRepository.existsByAccountId(request.getAccountId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Hồ sơ cho tài khoản này đã tồn tại!");
        }

        String normalizedEmail = request.getEmail() == null ? null : request.getEmail().trim().toLowerCase();
        Profile profile = Profile.builder()
                .accountId(request.getAccountId())
                .fullName(request.getFullName())
                .phoneNumber(request.getPhoneNumber())
                .email(normalizedEmail)
                .build();

        Profile savedProfile = profileRepository.save(profile);
        return mapToResponse(savedProfile);
    }

    public ProfileResponse getProfileByAccountId(String accountId) {
        Profile profile = profileRepository.findByAccountId(accountId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ của tài khoản: " + accountId));
        return mapToResponse(profile);
    }

    public ProfileResponse getProfileById(String id) {
        Profile profile = profileRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ với ID: " + id));
        return mapToResponse(profile);
    }

    public PublicProfileResponse getPublicProfileByAccountId(String accountId) {
        Profile profile = profileRepository.findByAccountId(accountId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ của tài khoản: " + accountId));
        return mapToPublicResponse(profile);
    }

    public PublicProfileResponse getPublicProfileById(String id) {
        Profile profile = profileRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ với ID: " + id));
        return mapToPublicResponse(profile);
    }

    @Transactional
    public ProfileResponse updateProfile(String accountId, ProfileUpdateRequest request) {
        Profile profile = profileRepository.findByAccountId(accountId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ để cập nhật!"));

        if (request.getFullName() != null) profile.setFullName(request.getFullName().trim());
        if (request.getPhone() != null) {
            String newPhone = request.getPhone().trim();
            if (!newPhone.matches("[0-9]{10}")) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Số điện thoại phải gồm đúng 10 chữ số.");
            }
            syncPhoneToIdentityService(accountId, newPhone);
            profile.setPhoneNumber(newPhone);
        }
        if (request.getAvatarUrl() != null) profile.setAvatarUrl(request.getAvatarUrl());
        if (request.getDateOfBirth() != null) profile.setDateOfBirth(request.getDateOfBirth());
        if (request.getBio() != null) profile.setBio(request.getBio());

        Profile updatedProfile = profileRepository.save(profile);
        return mapToResponse(updatedProfile);
    }

    private void syncPhoneToIdentityService(String accountId, String phoneNumber) {
        try {
            restClient.patch()
                    .uri(identityServiceUrl + "/internal/accounts/" + accountId + "/phone")
                    .header("X-Internal-Key", internalKey)
                    .body(Map.of("phoneNumber", phoneNumber))
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception e) {
            log.error("Không thể đồng bộ số điện thoại sang identity-service cho account {}", accountId, e);
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Không thể đồng bộ số điện thoại với tài khoản.");
        }
    }

    public List<ProfileResponse> all() {
        return profileRepository.findAll().stream().map(this::mapToResponse).toList();
    }

    private ProfileResponse mapToResponse(Profile profile) {
        return ProfileResponse.builder()
                .id(profile.getId())
                .accountId(profile.getAccountId())
                .email(profile.getEmail())
                .fullName(profile.getFullName())
                .phone(profile.getPhoneNumber())
                .avatarUrl(profile.getAvatarUrl())
                .dateOfBirth(profile.getDateOfBirth())
                .bio(profile.getBio())
                .accountTier(profile.getAccountTier())
                .maxPostLimit(profile.getMaxPostLimit())
                .postDurationDays(profile.getPostDurationDays())
                .kycStatus(profile.getKycStatus())
                .createdAt(profile.getCreatedAt())
                .updatedAt(profile.getUpdatedAt())
                .build();
    }

    private PublicProfileResponse mapToPublicResponse(Profile profile) {
        return PublicProfileResponse.builder()
                .id(profile.getId())
                .accountId(profile.getAccountId())
                .fullName(profile.getFullName())
                .avatarUrl(profile.getAvatarUrl())
                .bio(profile.getBio())
                .accountTier(profile.getAccountTier())
                .kycStatus(profile.getKycStatus())
                .createdAt(profile.getCreatedAt())
                .build();
    }

    @Transactional
    public void syncEmail(String accountId, String email) {
        Profile profile = profileRepository.findByAccountId(accountId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ!"));
        String normalized = email == null ? null : email.trim().toLowerCase();
        profile.setEmail(normalized);
        profileRepository.save(profile);
    }
}