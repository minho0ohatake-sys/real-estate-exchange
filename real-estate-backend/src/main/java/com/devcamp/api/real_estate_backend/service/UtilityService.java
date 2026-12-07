
package com.devcamp.api.real_estate_backend.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import com.devcamp.api.real_estate_backend.model.Utility;
import com.devcamp.api.real_estate_backend.repository.UtilityRepository;

// Nghiệp vụ tiện ích.
@Service
public class UtilityService {

    @Autowired
    private UtilityRepository utilityRepository;

    public Page<Utility> getUtilities(int page, int size) {
        validatePagination(page, size);

        Pageable pageable = PageRequest.of(page, size, Sort.by("id").descending());
        return utilityRepository.findAll(pageable);
    }

    public Utility getUtilityById(Integer id) {
        return utilityRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy tiện ích với ID: " + id));
    }

    // Tìm kiếm tiện ích.
    public Page<Utility> searchUtilities(
            String keyword, int page, int size) {

        validatePagination(page, size);

        if (!StringUtils.hasText(keyword)) {
            throw new IllegalArgumentException(
                    "Từ khóa tìm kiếm không được để trống");
        }

        Pageable pageable = PageRequest.of(page, size, Sort.by("id").descending());

        return utilityRepository.searchUtilities(
                keyword.trim(), pageable);
    }

    // Tạo tiện ích.
    public Utility createUtility(Utility utility) {
        validateUtility(utility);

        utility.setId(null);
        utility.setName(utility.getName().trim());

        return utilityRepository.save(utility);
    }

    // Cập nhật tiện ích.
    public Utility updateUtility(Integer id, Utility utility) {
        validateUtility(utility);

        Utility existing = getUtilityById(id);

        existing.setName(utility.getName().trim());
        existing.setDescription(utility.getDescription());
        existing.setPhoto(utility.getPhoto());

        return utilityRepository.save(existing);
    }

    public void deleteUtility(Integer id) {
        Utility utility = getUtilityById(id);
        utilityRepository.delete(utility);
    }

    private void validatePagination(int page, int size) {
        if (page < 0) {
            throw new IllegalArgumentException(
                    "Page phải lớn hơn hoặc bằng 0");
        }

        if (size < 1 || size > 100) {
            throw new IllegalArgumentException(
                    "Size phải nằm trong khoảng 1 đến 100");
        }
    }

    private void validateUtility(Utility utility) {
        if (utility == null) {
            throw new IllegalArgumentException(
                    "Dữ liệu tiện ích không được để trống");
        }

        if (!StringUtils.hasText(utility.getName())) {
            throw new IllegalArgumentException(
                    "Tên tiện ích không được để trống");
        }

        if (utility.getName().trim().length() > 1000) {
            throw new IllegalArgumentException(
                    "Tên tiện ích không được vượt quá 1000 ký tự");
        }

        if (utility.getPhoto() != null
                && utility.getPhoto().length() > 5000) {
            throw new IllegalArgumentException(
                    "Photo không được vượt quá 5000 ký tự");
        }
    }
}
