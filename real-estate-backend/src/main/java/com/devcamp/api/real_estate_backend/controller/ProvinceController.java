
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

import com.devcamp.api.real_estate_backend.model.Province;
import com.devcamp.api.real_estate_backend.service.ProvinceService;

// REST API quản lý tỉnh/thành phố.
@RestController
@CrossOrigin
@RequestMapping("/api/provinces")
public class ProvinceController {

    @Autowired
    private ProvinceService provinceService;

    // Giữ endpoint cũ trả toàn bộ danh sách cho các form chọn địa chỉ.
    @GetMapping
    public List<Province> getAllProvinces() {
        return provinceService.getAllProvinces();
    }

    // Danh sách phân trang dùng cho trang quản trị.
    @GetMapping("/paged")
    public ResponseEntity<Page<Province>> getProvinces(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                provinceService.getProvinces(page, size));
    }

    // Tìm kiếm tỉnh/thành phố.
    @GetMapping("/search")
    public ResponseEntity<Page<Province>> searchProvinces(
            @RequestParam String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                provinceService.searchProvinces(keyword, page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Province> getProvinceById(
            @PathVariable Integer id) {

        return ResponseEntity.ok(
                provinceService.getProvinceById(id));
    }

    // Tạo tỉnh/thành phố.
    @PostMapping
    public ResponseEntity<Province> createProvince(
            @RequestBody Province province) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(provinceService.createProvince(province));
    }

    // Cập nhật tỉnh/thành phố.
    @PutMapping("/{id}")
    public ResponseEntity<Province> updateProvince(
            @PathVariable Integer id,
            @RequestBody Province province) {

        return ResponseEntity.ok(
                provinceService.updateProvince(id, province));
    }

    // Xóa tỉnh/thành phố.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProvince(
            @PathVariable Integer id) {

        provinceService.deleteProvince(id);
        return ResponseEntity.noContent().build();
    }
}
