
package com.devcamp.api.real_estate_backend.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import com.devcamp.api.real_estate_backend.model.ConstructionContractor;
import com.devcamp.api.real_estate_backend.repository.ConstructionContractorRepository;

// Nghiệp vụ nhà thầu xây dựng.
@Service
public class ConstructionContractorService {

    @Autowired
    private ConstructionContractorRepository constructionContractorRepository;

    public Page<ConstructionContractor> getConstructionContractors(
            int page, int size) {

        validatePagination(page, size);

        Pageable pageable = PageRequest.of(page, size, Sort.by("id").descending());
        return constructionContractorRepository.findAll(pageable);
    }

    public ConstructionContractor getConstructionContractorById(Integer id) {
        return constructionContractorRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy nhà thầu xây dựng với ID: " + id));
    }

    // Tìm kiếm nhà thầu xây dựng.
    public Page<ConstructionContractor> searchConstructionContractors(
            String keyword, int page, int size) {

        validatePagination(page, size);

        if (!StringUtils.hasText(keyword)) {
            throw new IllegalArgumentException(
                    "Từ khóa tìm kiếm không được để trống");
        }

        Pageable pageable = PageRequest.of(page, size, Sort.by("id").descending());

        return constructionContractorRepository
                .searchConstructionContractors(keyword.trim(), pageable);
    }

    // Tạo nhà thầu xây dựng.
    public ConstructionContractor createConstructionContractor(
            ConstructionContractor contractor) {

        validateContractor(contractor);

        contractor.setId(null);
        contractor.setName(contractor.getName().trim());

        return constructionContractorRepository.save(contractor);
    }

    // Cập nhật nhà thầu xây dựng.
    public ConstructionContractor updateConstructionContractor(
            Integer id, ConstructionContractor contractor) {

        validateContractor(contractor);

        ConstructionContractor existing = getConstructionContractorById(id);

        existing.setName(contractor.getName().trim());
        existing.setDescription(contractor.getDescription());
        existing.setProjects(contractor.getProjects());
        existing.setAddress(contractor.getAddress());
        existing.setPhone(contractor.getPhone());
        existing.setPhone2(contractor.getPhone2());
        existing.setFax(contractor.getFax());
        existing.setEmail(contractor.getEmail());
        existing.setWebsite(contractor.getWebsite());
        existing.setNote(contractor.getNote());

        return constructionContractorRepository.save(existing);
    }

    public void deleteConstructionContractor(Integer id) {
        ConstructionContractor contractor = getConstructionContractorById(id);

        constructionContractorRepository.delete(contractor);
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

    private void validateContractor(ConstructionContractor contractor) {
        if (contractor == null) {
            throw new IllegalArgumentException(
                    "Dữ liệu nhà thầu không được để trống");
        }

        if (!StringUtils.hasText(contractor.getName())) {
            throw new IllegalArgumentException(
                    "Tên nhà thầu không được để trống");
        }

        checkLength("name", contractor.getName(), 1000);
        checkLength("description", contractor.getDescription(), 5000);
        checkLength("projects", contractor.getProjects(), 2000);
        checkLength("phone", contractor.getPhone(), 50);
        checkLength("phone2", contractor.getPhone2(), 50);
        checkLength("fax", contractor.getFax(), 50);
        checkLength("email", contractor.getEmail(), 200);
        checkLength("website", contractor.getWebsite(), 1000);
    }

    private void checkLength(String field, String value, int maxLength) {
        if (value != null && value.length() > maxLength) {
            throw new IllegalArgumentException(
                    field + " không được vượt quá "
                            + maxLength + " ký tự");
        }
    }
}
