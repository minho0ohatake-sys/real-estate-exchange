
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
import com.devcamp.api.real_estate_backend.model.Street;
import com.devcamp.api.real_estate_backend.repository.DistrictRepository;
import com.devcamp.api.real_estate_backend.repository.ProjectRepository;
import com.devcamp.api.real_estate_backend.repository.RealEstateRepository;
import com.devcamp.api.real_estate_backend.repository.StreetRepository;

// Nghiệp vụ đường/phố.
@Service
public class StreetService {

    @Autowired
    private StreetRepository streetRepository;

    @Autowired
    private DistrictRepository districtRepository;

    @Autowired
    private RealEstateRepository realEstateRepository;

    @Autowired
    private ProjectRepository projectRepository;

    public List<Street> getStreets(Integer districtId) {
        if (districtId == null) {
            return streetRepository.findAll(
                    Sort.by("id").ascending());
        }

        return streetRepository.findByDistrictId(districtId);
    }

    public Page<Street> getStreets(
            int page, int size, Integer districtId) {

        validatePagination(page, size);

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by("id").ascending());

        if (districtId == null) {
            return streetRepository.findAll(pageable);
        }

        return streetRepository.findByDistrictId(
                districtId, pageable);
    }

    // Tìm kiếm đường/phố.
    public Page<Street> searchStreets(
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

        return streetRepository.searchStreets(
                keyword.trim(), pageable);
    }

    public Street getStreetById(Integer id) {
        validateId(id);

        return streetRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy đường/phố với ID: " + id));
    }

    // Tạo đường/phố.
    public Street createStreet(Street street) {
        District district = validateStreet(street);

        street.setId(null);
        street.setName(street.getName().trim());
        street.setPrefix(trimOrNull(street.getPrefix()));
        street.setDistrictId(district.getId());
        // Đồng bộ tỉnh/thành phố theo quận/huyện đã chọn.
        street.setProvinceId(district.getProvinceId());

        return streetRepository.save(street);
    }

    // Cập nhật đường/phố.
    public Street updateStreet(Integer id, Street street) {
        District district = validateStreet(street);

        Street existing = getStreetById(id);
        existing.setName(street.getName().trim());
        existing.setPrefix(trimOrNull(street.getPrefix()));
        existing.setDistrictId(district.getId());
        // Đồng bộ tỉnh/thành phố theo quận/huyện đã chọn.
        existing.setProvinceId(district.getProvinceId());

        return streetRepository.save(existing);
    }

    // Xóa đường/phố.
    public void deleteStreet(Integer id) {
        Street existing = getStreetById(id);

        if (realEstateRepository.existsByStreetId(id)) {
            throw new IllegalStateException(
                    "Không thể xóa đường/phố vì vẫn còn bất động sản liên kết.");
        }

        if (projectRepository.existsByStreetId(id)) {
            throw new IllegalStateException(
                    "Không thể xóa đường/phố vì vẫn còn dự án liên kết.");
        }

        streetRepository.delete(existing);
    }

    private District validateStreet(Street street) {
        if (street == null) {
            throw new IllegalArgumentException(
                    "Dữ liệu đường/phố không được để trống");
        }

        if (!StringUtils.hasText(street.getName())) {
            throw new IllegalArgumentException(
                    "Tên đường/phố không được để trống");
        }

        String name = street.getName().trim();

        if (name.length() > 100) {
            throw new IllegalArgumentException(
                    "Tên đường/phố không được vượt quá 100 ký tự");
        }

        if (street.getPrefix() != null
                && street.getPrefix().trim().length() > 20) {
            throw new IllegalArgumentException(
                    "Loại đơn vị hành chính không được vượt quá 20 ký tự");
        }

        if (street.getDistrictId() == null) {
            throw new IllegalArgumentException(
                    "Vui lòng chọn quận/huyện");
        }

        return districtRepository.findById(street.getDistrictId())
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
                    "ID đường/phố không hợp lệ");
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
