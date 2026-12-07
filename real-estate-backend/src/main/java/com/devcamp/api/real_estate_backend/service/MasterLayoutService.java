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

import com.devcamp.api.real_estate_backend.model.MasterLayout;
import com.devcamp.api.real_estate_backend.repository.MasterLayoutRepository;

// Nghiệp vụ mặt bằng.
@Service
public class MasterLayoutService {

    @Autowired
    private MasterLayoutRepository masterLayoutRepository;

    public Page<MasterLayout> getMasterLayouts(int page, int size) {
        if (page < 0 || size < 1) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid page or size");
        }

        Pageable pageable = PageRequest.of(
                page, size, Sort.by("id").descending());
        return masterLayoutRepository.findAll(pageable);
    }

    /**
     * Tìm kiếm mặt bằng theo tên hoặc mô tả.
     */
    public Page<MasterLayout> searchMasterLayouts(
            String keyword, int page, int size) {

        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "page phải >= 0, size phải từ 1 đến 100");
        }

        if (!StringUtils.hasText(keyword)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Từ khóa tìm kiếm không được để trống");
        }

        Pageable pageable = PageRequest.of(
                page, size, Sort.by("id").descending());

        return masterLayoutRepository.searchMasterLayouts(
                keyword.trim(), pageable);
    }

    public MasterLayout getMasterLayoutById(Integer id) {
        return masterLayoutRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Master layout not found with ID: " + id));
    }

    public MasterLayout createMasterLayout(MasterLayout masterLayout) {
        validateMasterLayout(masterLayout);
        masterLayout.setId(null);
        return masterLayoutRepository.save(masterLayout);
    }

    // Cập nhật mặt bằng.
    public MasterLayout updateMasterLayout(
            Integer id, MasterLayout masterLayout) {

        MasterLayout existing = getMasterLayoutById(id);
        validateMasterLayout(masterLayout);

        existing.setName(masterLayout.getName());
        existing.setDescription(masterLayout.getDescription());
        existing.setProjectId(masterLayout.getProjectId());
        existing.setAcreage(masterLayout.getAcreage());
        existing.setApartmentList(masterLayout.getApartmentList());
        existing.setPhoto(masterLayout.getPhoto());

        return masterLayoutRepository.save(existing);
    }

    public void deleteMasterLayout(Integer id) {
        MasterLayout existing = getMasterLayoutById(id);
        masterLayoutRepository.delete(existing);
    }

    public List<MasterLayout> getByProjectId(Integer projectId) {
        return masterLayoutRepository.findAll()
                .stream()
                .filter(item -> item.getProjectId().equals(projectId))
                .toList();
    }

    private void validateMasterLayout(MasterLayout masterLayout) {
        if (masterLayout.getName() == null
                || masterLayout.getName().trim().isEmpty()
                || masterLayout.getName().length() > 1000
                || masterLayout.getProjectId() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Name and projectId are required");
        }

        if (masterLayout.getDescription() != null
                && masterLayout.getDescription().length() > 5000) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Description is too long");
        }

        if (masterLayout.getAcreage() != null
                && masterLayout.getAcreage().signum() < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Acreage cannot be negative");
        }
    }
}