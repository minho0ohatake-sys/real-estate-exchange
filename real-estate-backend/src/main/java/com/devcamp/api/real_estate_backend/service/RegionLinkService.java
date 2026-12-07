package com.devcamp.api.real_estate_backend.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import com.devcamp.api.real_estate_backend.model.RegionLink;
import com.devcamp.api.real_estate_backend.repository.RegionLinkRepository;

// Nghiệp vụ liên kết vùng.
@Service
public class RegionLinkService {

    @Autowired
    private RegionLinkRepository regionLinkRepository;

    public Page<RegionLink> getRegionLinks(int page, int size) {
        if (page < 0 || size < 1) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid page or size");
        }

        Pageable pageable = PageRequest.of(page, size, Sort.by("id").descending());
        return regionLinkRepository.findAll(pageable);
    }

    /**
     * Tìm kiếm liên kết vùng theo tên, địa chỉ hoặc mô tả.
     */
    public Page<RegionLink> searchRegionLinks(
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

        return regionLinkRepository.searchRegionLinks(
                keyword.trim(), pageable);
    }

    public RegionLink getRegionLinkById(Integer id) {
        return regionLinkRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Region link not found with ID: " + id));
    }

    public RegionLink createRegionLink(RegionLink regionLink) {
        validateRegionLink(regionLink);
        regionLink.setId(null);
        return regionLinkRepository.save(regionLink);
    }

    // Cập nhật liên kết vùng.
    public RegionLink updateRegionLink(Integer id, RegionLink regionLink) {
        RegionLink existing = getRegionLinkById(id);
        validateRegionLink(regionLink);

        existing.setName(regionLink.getName());
        existing.setDescription(regionLink.getDescription());
        existing.setPhoto(regionLink.getPhoto());
        existing.setAddress(regionLink.getAddress());
        existing.setLat(regionLink.getLat());
        existing.setLng(regionLink.getLng());

        return regionLinkRepository.save(existing);
    }

    public void deleteRegionLink(Integer id) {
        RegionLink existing = getRegionLinkById(id);
        regionLinkRepository.delete(existing);
    }

    private void validateRegionLink(RegionLink regionLink) {
        if (regionLink.getName() == null
                || regionLink.getName().trim().isEmpty()
                || regionLink.getName().length() > 1000) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Name is required and must not exceed 1000 characters");
        }

        if (regionLink.getPhoto() != null
                && regionLink.getPhoto().length() > 5000) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Photo is too long");
        }

        if (regionLink.getAddress() != null
                && regionLink.getAddress().length() > 5000) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Address is too long");
        }
    }
}