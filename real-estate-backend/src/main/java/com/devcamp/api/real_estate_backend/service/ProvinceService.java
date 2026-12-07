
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

import com.devcamp.api.real_estate_backend.model.Province;
import com.devcamp.api.real_estate_backend.repository.DistrictRepository;
import com.devcamp.api.real_estate_backend.repository.ProjectRepository;
import com.devcamp.api.real_estate_backend.repository.ProvinceRepository;
import com.devcamp.api.real_estate_backend.repository.RealEstateRepository;

// Nghiệp vụ tỉnh/thành phố.
@Service
public class ProvinceService {

    @Autowired
    private ProvinceRepository provinceRepository;

    @Autowired
    private DistrictRepository districtRepository;

    @Autowired
    private RealEstateRepository realEstateRepository;

    @Autowired
    private ProjectRepository projectRepository;

    public List<Province> getAllProvinces() {
        return provinceRepository.findAll(
                Sort.by("id").ascending());
    }

    public Page<Province> getProvinces(int page, int size) {
        validatePagination(page, size);

        return provinceRepository.findAll(
                PageRequest.of(
                        page,
                        size,
                        Sort.by("id").ascending()));
    }

    // Tìm kiếm tỉnh/thành phố.
    public Page<Province> searchProvinces(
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

        return provinceRepository.searchProvinces(
                keyword.trim(), pageable);
    }

    public Province getProvinceById(Integer id) {
        validateId(id);

        return provinceRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy tỉnh/thành phố với ID: " + id));
    }

    // Tạo tỉnh/thành phố.
    public Province createProvince(Province province) {
        validateProvince(province);

        province.setId(null);
        province.setName(province.getName().trim());
        province.setCode(trimOrNull(province.getCode()));

        return provinceRepository.save(province);
    }

    // Cập nhật tỉnh/thành phố.
    public Province updateProvince(Integer id, Province province) {
        validateProvince(province);

        Province existing = getProvinceById(id);
        existing.setName(province.getName().trim());
        existing.setCode(trimOrNull(province.getCode()));

        return provinceRepository.save(existing);
    }

    // Xóa tỉnh/thành phố.
    public void deleteProvince(Integer id) {
        Province existing = getProvinceById(id);

        if (districtRepository.existsByProvinceId(id)) {
            throw new IllegalStateException(
                    "Không thể xóa tỉnh/thành phố vì vẫn còn quận/huyện liên kết. "
                            + "Vui lòng xóa hoặc chuyển các quận/huyện trước.");
        }

        if (realEstateRepository.existsByProvinceId(id)) {
            throw new IllegalStateException(
                    "Không thể xóa tỉnh/thành phố vì vẫn còn bất động sản liên kết.");
        }

        if (projectRepository.existsByProvinceId(id)) {
            throw new IllegalStateException(
                    "Không thể xóa tỉnh/thành phố vì vẫn còn dự án liên kết.");
        }

        provinceRepository.delete(existing);
    }

    private void validateProvince(Province province) {
        if (province == null) {
            throw new IllegalArgumentException(
                    "Dữ liệu tỉnh/thành phố không được để trống");
        }

        if (!StringUtils.hasText(province.getName())) {
            throw new IllegalArgumentException(
                    "Tên tỉnh/thành phố không được để trống");
        }

        String name = province.getName().trim();

        if (name.length() > 50) {
            throw new IllegalArgumentException(
                    "Tên tỉnh/thành phố không được vượt quá 50 ký tự");
        }

        if (province.getCode() != null
                && province.getCode().trim().length() > 20) {
            throw new IllegalArgumentException(
                    "Mã tỉnh/thành phố không được vượt quá 20 ký tự");
        }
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
                    "ID tỉnh/thành phố không hợp lệ");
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
