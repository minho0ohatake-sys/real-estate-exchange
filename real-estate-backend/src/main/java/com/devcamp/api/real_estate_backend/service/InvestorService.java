
package com.devcamp.api.real_estate_backend.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import com.devcamp.api.real_estate_backend.model.Investor;
import com.devcamp.api.real_estate_backend.repository.InvestorRepository;

// Nghiệp vụ chủ đầu tư.
@Service
public class InvestorService {

    @Autowired
    private InvestorRepository investorRepository;

    public Page<Investor> getInvestors(int page, int size) {
        validatePagination(page, size);

        Pageable pageable = PageRequest.of(page, size, Sort.by("id").descending());
        return investorRepository.findAll(pageable);
    }

    public Investor getInvestorById(Integer id) {
        return investorRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy chủ đầu tư với ID: " + id));
    }

    // Tìm kiếm chủ đầu tư.
    public Page<Investor> searchInvestors(
            String keyword, int page, int size) {

        validatePagination(page, size);

        if (!StringUtils.hasText(keyword)) {
            throw new IllegalArgumentException("Từ khóa tìm kiếm không được để trống");
        }

        Pageable pageable = PageRequest.of(page, size, Sort.by("id").descending());
        return investorRepository.searchInvestors(keyword.trim(), pageable);
    }

    public Investor createInvestor(Investor investor) {
        validateInvestor(investor);

        investor.setId(null);

        return investorRepository.save(investor);
    }

    // Cập nhật chủ đầu tư.
    public Investor updateInvestor(Integer id, Investor investor) {
        validateInvestor(investor);

        Investor existingInvestor = getInvestorById(id);

        existingInvestor.setName(investor.getName().trim());
        existingInvestor.setDescription(investor.getDescription());
        existingInvestor.setProjects(investor.getProjects());
        existingInvestor.setAddress(investor.getAddress());
        existingInvestor.setPhone(investor.getPhone());
        existingInvestor.setPhone2(investor.getPhone2());
        existingInvestor.setFax(investor.getFax());
        existingInvestor.setEmail(investor.getEmail());
        existingInvestor.setWebsite(investor.getWebsite());
        existingInvestor.setNote(investor.getNote());

        return investorRepository.save(existingInvestor);
    }

    public void deleteInvestor(Integer id) {
        Investor investor = getInvestorById(id);
        investorRepository.delete(investor);
    }

    private void validatePagination(int page, int size) {
        if (page < 0) {
            throw new IllegalArgumentException("Page phải lớn hơn hoặc bằng 0");
        }

        if (size < 1 || size > 100) {
            throw new IllegalArgumentException("Size phải nằm trong khoảng 1 đến 100");
        }
    }

    private void validateInvestor(Investor investor) {
        if (investor == null) {
            throw new IllegalArgumentException("Dữ liệu chủ đầu tư không được để trống");
        }

        if (!StringUtils.hasText(investor.getName())) {
            throw new IllegalArgumentException("Tên chủ đầu tư không được để trống");
        }

        if (investor.getName().trim().length() > 1000) {
            throw new IllegalArgumentException("Tên chủ đầu tư không được vượt quá 1000 ký tự");
        }

        checkLength("description", investor.getDescription(), 5000);
        checkLength("projects", investor.getProjects(), 2000);
        checkLength("phone", investor.getPhone(), 50);
        checkLength("phone2", investor.getPhone2(), 50);
        checkLength("fax", investor.getFax(), 50);
        checkLength("email", investor.getEmail(), 200);
        checkLength("website", investor.getWebsite(), 1000);
    }

    private void checkLength(String field, String value, int maxLength) {
        if (value != null && value.length() > maxLength) {
            throw new IllegalArgumentException(
                    field + " không được vượt quá " + maxLength + " ký tự");
        }
    }
}
