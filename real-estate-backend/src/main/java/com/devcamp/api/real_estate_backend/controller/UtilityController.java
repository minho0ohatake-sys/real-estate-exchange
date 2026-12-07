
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

import com.devcamp.api.real_estate_backend.model.Utility;
import com.devcamp.api.real_estate_backend.service.UtilityService;

// REST API quản lý tiện ích.
@RestController
@CrossOrigin
@RequestMapping("/api/utilities")
public class UtilityController {

    @Autowired
    private UtilityService utilityService;

    @GetMapping
    public ResponseEntity<Page<Utility>> getAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                utilityService.getUtilities(page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Utility> getById(
            @PathVariable Integer id) {

        return ResponseEntity.ok(
                utilityService.getUtilityById(id));
    }

    // Tìm kiếm tiện ích.
    @GetMapping("/search")
    public ResponseEntity<Page<Utility>> search(
            @RequestParam String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                utilityService.searchUtilities(keyword, page, size));
    }

    // Tạo tiện ích.
    @PostMapping
    public ResponseEntity<Utility> create(
            @RequestBody Utility utility) {

        Utility created = utilityService.createUtility(utility);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(created);
    }

    // Cập nhật tiện ích.
    @PutMapping("/{id}")
    public ResponseEntity<Utility> update(
            @PathVariable Integer id,
            @RequestBody Utility utility) {

        return ResponseEntity.ok(
                utilityService.updateUtility(id, utility));
    }

    // Xóa tiện ích.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        utilityService.deleteUtility(id);
        return ResponseEntity.noContent().build();
    }
}
