package realEstateMarket.profile_service.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import realEstateMarket.profile_service.dto.request.SavedPropertyRequest;
import realEstateMarket.profile_service.dto.response.SavedPropertyResponse;
import realEstateMarket.profile_service.entity.SavedProperty;
import realEstateMarket.profile_service.repository.SavedPropertyRepository;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SavedPropertyService {

    private final SavedPropertyRepository savedPropertyRepository;

    @Transactional
    public SavedPropertyResponse saveProperty(SavedPropertyRequest request) {
        // Tránh lưu trùng lặp một bài đăng nhiều lần
        if (savedPropertyRepository.existsByProfileIdAndPropertyId(
                request.getProfileId(), request.getPropertyId())) {
            throw new RuntimeException("Bạn đã lưu bất động sản này rồi!");
        }

        SavedProperty savedProperty = SavedProperty.builder()
                .profileId(request.getProfileId())
                .propertyId(request.getPropertyId())
                .build();

        return mapToResponse(savedPropertyRepository.save(savedProperty));
    }

    public List<SavedPropertyResponse> getSavedPropertiesByProfile(String profileId) {
        return savedPropertyRepository.findByProfileId(profileId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    private SavedPropertyResponse mapToResponse(SavedProperty savedProperty) {
        return SavedPropertyResponse.builder()
                .id(savedProperty.getId())
                .profileId(savedProperty.getProfileId())
                .propertyId(savedProperty.getPropertyId())
                .createdAt(savedProperty.getCreatedAt())
                .build();
    }

    @Transactional
    public void unsaveProperty(String profileId, String propertyId) {
        // Kiểm tra xem có đang lưu không, có thì mới xóa
        if (savedPropertyRepository.existsByProfileIdAndPropertyId(profileId, propertyId)) {
            savedPropertyRepository.deleteByProfileIdAndPropertyId(profileId, propertyId);
        } else {
            throw new RuntimeException("Bạn chưa lưu bất động sản này, không thể bỏ lưu!");
        }
    }
}