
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

import com.devcamp.api.real_estate_backend.model.Ward;
import com.devcamp.api.real_estate_backend.service.WardService;

// REST API quản lý phường/xã.
@RestController
@CrossOrigin
@RequestMapping("/api/wards")
public class WardController {

    @Autowired
    private WardService wardService;

    // Giữ endpoint cũ trả danh sách theo quận/huyện cho các form chọn địa chỉ.
    @GetMapping
    public List<Ward> getWards(
            @RequestParam(required = false) Integer districtId) {

        return wardService.getWards(districtId);
    }

    // Danh sách phân trang dùng cho trang quản trị.
    @GetMapping("/paged")
    public ResponseEntity<Page<Ward>> getWardsPaged(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) Integer districtId) {

        return ResponseEntity.ok(
                wardService.getWards(
                        page, size, districtId));
    }

    // Tìm kiếm phường/xã.
    @GetMapping("/search")
    public ResponseEntity<Page<Ward>> searchWards(
            @RequestParam String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                wardService.searchWards(keyword, page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Ward> getWardById(
            @PathVariable Integer id) {

        return ResponseEntity.ok(
                wardService.getWardById(id));
    }

    // Tạo phường/xã.
    @PostMapping
    public ResponseEntity<Ward> createWard(
            @RequestBody Ward ward) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(wardService.createWard(ward));
    }

    // Cập nhật phường/xã.
    @PutMapping("/{id}")
    public ResponseEntity<Ward> updateWard(
            @PathVariable Integer id,
            @RequestBody Ward ward) {

        return ResponseEntity.ok(
                wardService.updateWard(id, ward));
    }

    // Xóa phường/xã.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteWard(
            @PathVariable Integer id) {

        wardService.deleteWard(id);
        return ResponseEntity.noContent().build();
    }
}
