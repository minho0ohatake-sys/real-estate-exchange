
package com.devcamp.api.real_estate_backend.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import com.devcamp.api.real_estate_backend.model.DesignUnit;
import com.devcamp.api.real_estate_backend.repository.DesignUnitRepository;

// Nghiệp vụ đơn vị thiết kế.
@Service
public class DesignUnitService {

    @Autowired
    private DesignUnitRepository designUnitRepository;

    public Page<DesignUnit> getDesignUnits(int page, int size) {
        validatePagination(page, size);

        Pageable pageable = PageRequest.of(page, size, Sort.by("id").descending());
        return designUnitRepository.findAll(pageable);
    }

    public DesignUnit getDesignUnitById(Integer id) {
        return designUnitRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy đơn vị thiết kế với ID: " + id));
    }

    // Tìm kiếm đơn vị thiết kế.
    public Page<DesignUnit> searchDesignUnits(
            String keyword, int page, int size) {

        validatePagination(page, size);

        if (!StringUtils.hasText(keyword)) {
            throw new IllegalArgumentException(
                    "Từ khóa tìm kiếm không được để trống");
        }

        Pageable pageable = PageRequest.of(page, size, Sort.by("id").descending());

        return designUnitRepository.searchDesignUnits(
                keyword.trim(), pageable);
    }

    // Tạo đơn vị thiết kế.
    public DesignUnit createDesignUnit(DesignUnit designUnit) {
        validateDesignUnit(designUnit);

        designUnit.setId(null);
        designUnit.setName(designUnit.getName().trim());

        return designUnitRepository.save(designUnit);
    }

    // Cập nhật đơn vị thiết kế.
    public DesignUnit updateDesignUnit(
            Integer id, DesignUnit designUnit) {

        validateDesignUnit(designUnit);

        DesignUnit existing = getDesignUnitById(id);

        existing.setName(designUnit.getName().trim());
        existing.setDescription(designUnit.getDescription());
        existing.setProjects(designUnit.getProjects());
        existing.setAddress(designUnit.getAddress());
        existing.setPhone(designUnit.getPhone());
        existing.setPhone2(designUnit.getPhone2());
        existing.setFax(designUnit.getFax());
        existing.setEmail(designUnit.getEmail());
        existing.setWebsite(designUnit.getWebsite());
        existing.setNote(designUnit.getNote());

        return designUnitRepository.save(existing);
    }

    public void deleteDesignUnit(Integer id) {
        DesignUnit designUnit = getDesignUnitById(id);
        designUnitRepository.delete(designUnit);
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

    private void validateDesignUnit(DesignUnit designUnit) {
        if (designUnit == null) {
            throw new IllegalArgumentException(
                    "Dữ liệu đơn vị thiết kế không được để trống");
        }

        if (!StringUtils.hasText(designUnit.getName())) {
            throw new IllegalArgumentException(
                    "Tên đơn vị thiết kế không được để trống");
        }

        checkLength("name", designUnit.getName(), 1000);
        checkLength("description", designUnit.getDescription(), 5000);
        checkLength("projects", designUnit.getProjects(), 2000);
        checkLength("phone", designUnit.getPhone(), 50);
        checkLength("phone2", designUnit.getPhone2(), 50);
        checkLength("fax", designUnit.getFax(), 50);
        checkLength("email", designUnit.getEmail(), 200);
        checkLength("website", designUnit.getWebsite(), 1000);
    }

    private void checkLength(
            String field, String value, int maxLength) {

        if (value != null && value.length() > maxLength) {
            throw new IllegalArgumentException(
                    field + " không được vượt quá "
                            + maxLength + " ký tự");
        }
    }
}
