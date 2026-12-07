
package com.devcamp.api.real_estate_backend.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import com.devcamp.api.real_estate_backend.model.District;
import com.devcamp.api.real_estate_backend.model.Ward;
import com.devcamp.api.real_estate_backend.repository.DistrictRepository;
import com.devcamp.api.real_estate_backend.repository.ProjectRepository;
import com.devcamp.api.real_estate_backend.repository.RealEstateRepository;
import com.devcamp.api.real_estate_backend.repository.WardRepository;

// Nghiệp vụ phường/xã.
@Service
public class WardService {

    @Autowired
    private WardRepository wardRepository;

    @Autowired
    private DistrictRepository districtRepository;

    @Autowired
    private RealEstateRepository realEstateRepository;

    @Autowired
    private ProjectRepository projectRepository;

    public List<Ward> getWards(Integer districtId) {
        if (districtId == null) {
            return wardRepository.findAll(
                    Sort.by("id").ascending());
        }

        return wardRepository.findByDistrictId(districtId);
    }

    public Page<Ward> getWards(
            int page, int size, Integer districtId) {

        validatePagination(page, size);

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by("id").ascending());

        if (districtId == null) {
            return wardRepository.findAll(pageable);
        }

        return wardRepository.findByDistrictId(
                districtId, pageable);
    }

    // Tìm kiếm phường/xã.
    public Page<Ward> searchWards(
            String keyword, int page, int size) {

        validatePagination(page, size);

        if (!StringUtils.hasText(keyword)) {
            throw new IllegalArgumentException(
                    "Từ khóa tìm kiếm không được để trống");
        }

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by("id").ascending());

        return wardRepository.searchWards(
                keyword.trim(), pageable);
    }

    public Ward getWardById(Integer id) {
        validateId(id);

        return wardRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy phường/xã với ID: " + id));
    }

    // Tạo phường/xã.
    public Ward createWard(Ward ward) {
        District district = validateWard(ward);

        ward.setId(null);
        ward.setName(ward.getName().trim());
        ward.setPrefix(trimOrNull(ward.getPrefix()));
        ward.setDistrictId(district.getId());
        // Đồng bộ tỉnh/thành phố theo quận/huyện đã chọn.
        ward.setProvinceId(district.getProvinceId());

        return wardRepository.save(ward);
    }

    // Cập nhật phường/xã.
    public Ward updateWard(Integer id, Ward ward) {
        District district = validateWard(ward);

        Ward existing = getWardById(id);
        existing.setName(ward.getName().trim());
        existing.setPrefix(trimOrNull(ward.getPrefix()));
        existing.setDistrictId(district.getId());
        // Đồng bộ tỉnh/thành phố theo quận/huyện đã chọn.
        existing.setProvinceId(district.getProvinceId());

        return wardRepository.save(existing);
    }

    // Xóa phường/xã.
    public void deleteWard(Integer id) {
        Ward existing = getWardById(id);

        if (realEstateRepository.existsByWardsId(id)) {
            throw new IllegalStateException(
                    "Không thể xóa phường/xã vì vẫn còn bất động sản liên kết.");
        }

        if (projectRepository.existsByWardId(id)) {
            throw new IllegalStateException(
                    "Không thể xóa phường/xã vì vẫn còn dự án liên kết.");
        }

        wardRepository.delete(existing);
    }

    private District validateWard(Ward ward) {
        if (ward == null) {
            throw new IllegalArgumentException(
                    "Dữ liệu phường/xã không được để trống");
        }

        if (!StringUtils.hasText(ward.getName())) {
            throw new IllegalArgumentException(
                    "Tên phường/xã không được để trống");
        }

        String name = ward.getName().trim();

        if (name.length() > 50) {
            throw new IllegalArgumentException(
                    "Tên phường/xã không được vượt quá 50 ký tự");
        }

        if (ward.getPrefix() != null
                && ward.getPrefix().trim().length() > 20) {
            throw new IllegalArgumentException(
                    "Loại đơn vị hành chính không được vượt quá 20 ký tự");
        }

        if (ward.getDistrictId() == null) {
            throw new IllegalArgumentException(
                    "Vui lòng chọn quận/huyện");
        }

        return districtRepository.findById(ward.getDistrictId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Quận/huyện không tồn tại"));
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

    private void validateId(Integer id) {
        if (id == null || id < 1) {
            throw new IllegalArgumentException(
                    "ID phường/xã không hợp lệ");
        }
    }

    private String trimOrNull(String value) {
        if (value == null) {
            return null;
        }

        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
