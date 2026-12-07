
package com.devcamp.api.real_estate_backend.controller;

import java.util.List;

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

import com.devcamp.api.real_estate_backend.model.District;
import com.devcamp.api.real_estate_backend.service.DistrictService;

// REST API quản lý quận/huyện.
@RestController
@CrossOrigin
@RequestMapping("/api/districts")
public class DistrictController {

    @Autowired
    private DistrictService districtService;

    // Giữ endpoint cũ trả danh sách theo tỉnh cho các form chọn địa chỉ.
    @GetMapping
    public List<District> getDistricts(
            @RequestParam(required = false) Integer provinceId) {

        return districtService.getDistricts(provinceId);
    }

    // Danh sách phân trang dùng cho trang quản trị.
    @GetMapping("/paged")
    public ResponseEntity<Page<District>> getDistrictsPaged(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) Integer provinceId) {

        return ResponseEntity.ok(
                districtService.getDistricts(
                        page, size, provinceId));
    }

    // Tìm kiếm quận/huyện.
    @GetMapping("/search")
    public ResponseEntity<Page<District>> searchDistricts(
            @RequestParam String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                districtService.searchDistricts(
                        keyword, page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<District> getDistrictById(
            @PathVariable Integer id) {

        return ResponseEntity.ok(
                districtService.getDistrictById(id));
    }

    // Tạo quận/huyện.
    @PostMapping
    public ResponseEntity<District> createDistrict(
            @RequestBody District district) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(districtService.createDistrict(district));
    }

    // Cập nhật quận/huyện.
    @PutMapping("/{id}")
    public ResponseEntity<District> updateDistrict(
            @PathVariable Integer id,
            @RequestBody District district) {

        return ResponseEntity.ok(
                districtService.updateDistrict(id, district));
    }

    // Xóa quận/huyện.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDistrict(
            @PathVariable Integer id) {

        districtService.deleteDistrict(id);
        return ResponseEntity.noContent().build();
    }
}
