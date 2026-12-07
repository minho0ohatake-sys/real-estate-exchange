
package com.devcamp.api.real_estate_backend.service;

import java.util.List;
import java.util.Objects;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import com.devcamp.api.real_estate_backend.model.District;
import com.devcamp.api.real_estate_backend.repository.DistrictRepository;
import com.devcamp.api.real_estate_backend.repository.ProjectRepository;
import com.devcamp.api.real_estate_backend.repository.ProvinceRepository;
import com.devcamp.api.real_estate_backend.repository.RealEstateRepository;
import com.devcamp.api.real_estate_backend.repository.StreetRepository;
import com.devcamp.api.real_estate_backend.repository.WardRepository;

// Nghiệp vụ quận/huyện.
@Service
public class DistrictService {

    @Autowired
    private DistrictRepository districtRepository;

    @Autowired
    private ProvinceRepository provinceRepository;

    @Autowired
    private WardRepository wardRepository;

    @Autowired
    private StreetRepository streetRepository;

    @Autowired
    private RealEstateRepository realEstateRepository;

    @Autowired
    private ProjectRepository projectRepository;

    public List<District> getDistricts(Integer provinceId) {
        if (provinceId == null) {
            return districtRepository.findAll(
                    Sort.by("id").ascending());
        }

        return districtRepository.findByProvinceId(provinceId);
    }

    public Page<District> getDistricts(
            int page, int size, Integer provinceId) {

        validatePagination(page, size);

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by("id").ascending());

        if (provinceId == null) {
            return districtRepository.findAll(pageable);
        }

        return districtRepository.findByProvinceId(
                provinceId, pageable);
    }

    // Tìm kiếm quận/huyện.
    public Page<District> searchDistricts(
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

        return districtRepository.searchDistricts(
                keyword.trim(), pageable);
    }

    public District getDistrictById(Integer id) {
        validateId(id);

        return districtRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy quận/huyện với ID: " + id));
    }

    // Tạo quận/huyện.
    public District createDistrict(District district) {
        validateDistrict(district);

        district.setId(null);
        district.setName(district.getName().trim());
        district.setPrefix(trimOrNull(district.getPrefix()));

        return districtRepository.save(district);
    }

    // Cập nhật quận/huyện.
    @Transactional
    public District updateDistrict(Integer id, District district) {
        validateDistrict(district);

        District existing = getDistrictById(id);
        Integer oldProvinceId = existing.getProvinceId();

        existing.setName(district.getName().trim());
        existing.setPrefix(trimOrNull(district.getPrefix()));
        existing.setProvinceId(district.getProvinceId());

        District saved = districtRepository.save(existing);

        // Nếu quận/huyện được chuyển sang tỉnh khác, đồng bộ lại
        // tỉnh/thành phố cho các phường/xã và đường/phố trực thuộc.
        if (!Objects.equals(oldProvinceId, saved.getProvinceId())) {
            wardRepository.updateProvinceIdByDistrictId(
                    id, saved.getProvinceId());
            streetRepository.updateProvinceIdByDistrictId(
                    id, saved.getProvinceId());
        }

        return saved;
    }

    // Xóa quận/huyện.
    public void deleteDistrict(Integer id) {
        District existing = getDistrictById(id);

        if (wardRepository.existsByDistrictId(id)) {
            throw new IllegalStateException(
                    "Không thể xóa quận/huyện vì vẫn còn phường/xã liên kết. "
                            + "Vui lòng xóa hoặc chuyển các phường/xã trước.");
        }

        if (streetRepository.existsByDistrictId(id)) {
            throw new IllegalStateException(
                    "Không thể xóa quận/huyện vì vẫn còn đường/phố liên kết. "
                            + "Vui lòng xóa hoặc chuyển các đường/phố trước.");
        }

        if (realEstateRepository.existsByDistrictId(id)) {
            throw new IllegalStateException(
                    "Không thể xóa quận/huyện vì vẫn còn bất động sản liên kết.");
        }

        if (projectRepository.existsByDistrictId(id)) {
            throw new IllegalStateException(
                    "Không thể xóa quận/huyện vì vẫn còn dự án liên kết.");
        }

        districtRepository.delete(existing);
    }

    private void validateDistrict(District district) {
        if (district == null) {
            throw new IllegalArgumentException(
                    "Dữ liệu quận/huyện không được để trống");
        }

        if (!StringUtils.hasText(district.getName())) {
            throw new IllegalArgumentException(
                    "Tên quận/huyện không được để trống");
        }

        String name = district.getName().trim();

        if (name.length() > 100) {
            throw new IllegalArgumentException(
                    "Tên quận/huyện không được vượt quá 100 ký tự");
        }

        if (district.getPrefix() != null
                && district.getPrefix().trim().length() > 20) {
            throw new IllegalArgumentException(
                    "Loại đơn vị hành chính không được vượt quá 20 ký tự");
        }

        if (district.getProvinceId() == null) {
            throw new IllegalArgumentException(
                    "Vui lòng chọn tỉnh/thành phố");
        }

        if (!provinceRepository.existsById(district.getProvinceId())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Tỉnh/thành phố không tồn tại");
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
                    "ID quận/huyện không hợp lệ");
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
