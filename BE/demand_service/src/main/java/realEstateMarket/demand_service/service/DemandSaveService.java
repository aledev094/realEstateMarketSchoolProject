package realEstateMarket.demand_service.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import realEstateMarket.demand_service.entity.DemandSave;
import realEstateMarket.demand_service.repository.DemandRepository;
import realEstateMarket.demand_service.repository.DemandSaveRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
public class DemandSaveService {
    private final DemandSaveRepository saves;
    private final DemandRepository demands;

    @Transactional(readOnly = true)
    public boolean saved(String accountId, String id) {
        return saves.findByAccountIdAndDemandId(accountId, id).isPresent();
    }

    @Transactional(readOnly = true)
    public List<String> savedDemandIds(String accountId) {
        return saves.findByAccountIdOrderByCreatedAtDesc(accountId).stream()
                .map(DemandSave::getDemandId)
                .toList();
    }

    @Transactional
    public void save(String accountId, String id) {
        if (!demands.existsById(id)) throw new IllegalArgumentException("Không tìm thấy bài đăng tìm mua");
        if (!saved(accountId, id)) saves.save(DemandSave.builder().accountId(accountId).demandId(id).build());
    }

    @Transactional
    public void remove(String accountId, String id) {
        saves.findByAccountIdAndDemandId(accountId, id).ifPresent(saves::delete);
    }
}
