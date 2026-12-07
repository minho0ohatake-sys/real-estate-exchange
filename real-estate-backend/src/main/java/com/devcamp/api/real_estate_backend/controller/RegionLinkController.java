package com.devcamp.api.real_estate_backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.devcamp.api.real_estate_backend.model.RegionLink;
import com.devcamp.api.real_estate_backend.service.RegionLinkService;

// REST API quản lý liên kết vùng.
@RestController
@CrossOrigin
@RequestMapping("/api/region-links")
public class RegionLinkController {

    @Autowired
    private RegionLinkService regionLinkService;

    @GetMapping
    public ResponseEntity<Page<RegionLink>> getAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                regionLinkService.getRegionLinks(page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<RegionLink> getById(@PathVariable Integer id) {
        return ResponseEntity.ok(
                regionLinkService.getRegionLinkById(id));
    }

    /**
     * Tìm kiếm liên kết vùng theo tên, địa chỉ hoặc mô tả.
     */
    @GetMapping("/search")
    public ResponseEntity<Page<RegionLink>> search(
            @RequestParam String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                regionLinkService.searchRegionLinks(keyword, page, size));
    }

    // Tạo liên kết vùng.
    @PostMapping
    public ResponseEntity<RegionLink> create(
            @RequestBody RegionLink regionLink) {

        RegionLink created = regionLinkService.createRegionLink(regionLink);

        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // Cập nhật liên kết vùng.
    @PutMapping("/{id}")
    public ResponseEntity<RegionLink> update(
            @PathVariable Integer id,
            @RequestBody RegionLink regionLink) {

        return ResponseEntity.ok(
                regionLinkService.updateRegionLink(id, regionLink));
    }

    // Xóa liên kết vùng.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        regionLinkService.deleteRegionLink(id);
        return ResponseEntity.noContent().build();
    }
}