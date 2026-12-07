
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

import com.devcamp.api.real_estate_backend.model.Street;
import com.devcamp.api.real_estate_backend.service.StreetService;

// REST API quản lý đường/phố.
@RestController
@CrossOrigin
@RequestMapping("/api/streets")
public class StreetController {

    @Autowired
    private StreetService streetService;

    // Giữ endpoint cũ trả danh sách theo quận/huyện cho các form chọn địa chỉ.
    @GetMapping
    public List<Street> getStreets(
            @RequestParam(required = false) Integer districtId) {

        return streetService.getStreets(districtId);
    }

    // Danh sách phân trang dùng cho trang quản trị.
    @GetMapping("/paged")
    public ResponseEntity<Page<Street>> getStreetsPaged(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) Integer districtId) {

        return ResponseEntity.ok(
                streetService.getStreets(
                        page, size, districtId));
    }

    // Tìm kiếm đường/phố.
    @GetMapping("/search")
    public ResponseEntity<Page<Street>> searchStreets(
            @RequestParam String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                streetService.searchStreets(keyword, page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Street> getStreetById(
            @PathVariable Integer id) {

        return ResponseEntity.ok(
                streetService.getStreetById(id));
    }

    // Tạo đường/phố.
    @PostMapping
    public ResponseEntity<Street> createStreet(
            @RequestBody Street street) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(streetService.createStreet(street));
    }

    // Cập nhật đường/phố.
    @PutMapping("/{id}")
    public ResponseEntity<Street> updateStreet(
            @PathVariable Integer id,
            @RequestBody Street street) {

        return ResponseEntity.ok(
                streetService.updateStreet(id, street));
    }

    // Xóa đường/phố.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteStreet(
            @PathVariable Integer id) {

        streetService.deleteStreet(id);
        return ResponseEntity.noContent().build();
    }
}
