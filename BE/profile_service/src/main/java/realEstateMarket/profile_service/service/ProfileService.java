package realEstateMarket.profile_service.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import realEstateMarket.profile_service.dto.request.ProfileCreationRequest;
import realEstateMarket.profile_service.dto.request.ProfileUpdateRequest;
import realEstateMarket.profile_service.dto.response.ProfileResponse;
import realEstateMarket.profile_service.entity.Profile;
import realEstateMarket.profile_service.repository.ProfileRepository;

@Service
@RequiredArgsConstructor
public class ProfileService {

    private final ProfileRepository profileRepository;

    @Transactional
    public ProfileResponse createProfile(ProfileCreationRequest request) {
        if (profileRepository.existsByAccountId(request.getAccountId())) {
            throw new RuntimeException("Hồ sơ cho tài khoản này đã tồn tại!");
        }

        Profile profile = Profile.builder()
                .accountId(request.getAccountId())
                .fullName(request.getFullName())
                .phoneNumber(request.getPhoneNumber())
                .email(request.getEmail())
                .build();

        Profile savedProfile = profileRepository.save(profile);
        return mapToResponse(savedProfile);
    }

    public ProfileResponse getProfileByAccountId(String accountId) {
        Profile profile = profileRepository.findByAccountId(accountId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy hồ sơ của tài khoản: " + accountId));
        return mapToResponse(profile);
    }

    public ProfileResponse getProfileById(String id) {
        Profile profile = profileRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy hồ sơ với ID: " + id));
        return mapToResponse(profile);
    }

    @Transactional
    public ProfileResponse updateProfile(String accountId, ProfileUpdateRequest request) {
        Profile profile = profileRepository.findByAccountId(accountId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy hồ sơ để cập nhật!"));

        if (request.getFullName() != null) profile.setFullName(request.getFullName());
        if (request.getPhone() != null) profile.setPhoneNumber(request.getPhone());
        if (request.getAvatarUrl() != null) profile.setAvatarUrl(request.getAvatarUrl());
        if (request.getDateOfBirth() != null) profile.setDateOfBirth(request.getDateOfBirth());
        if (request.getBio() != null) profile.setBio(request.getBio());

        Profile updatedProfile = profileRepository.save(profile);
        return mapToResponse(updatedProfile);
    }

    public java.util.List<ProfileResponse> all() { return profileRepository.findAll().stream().map(this::mapToResponse).toList(); }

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
}