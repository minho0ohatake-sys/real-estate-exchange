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

import com.devcamp.api.real_estate_backend.model.MasterLayout;
import com.devcamp.api.real_estate_backend.service.MasterLayoutService;

// REST API quản lý mặt bằng.
@RestController
@CrossOrigin
@RequestMapping("/api/master-layouts")
public class MasterLayoutController {

    @Autowired
    private MasterLayoutService masterLayoutService;

    @GetMapping
    public ResponseEntity<Page<MasterLayout>> getAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                masterLayoutService.getMasterLayouts(page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<MasterLayout> getById(
            @PathVariable Integer id) {

        return ResponseEntity.ok(
                masterLayoutService.getMasterLayoutById(id));
    }

    @GetMapping("/project/{projectId}")
    public ResponseEntity<List<MasterLayout>> getByProjectId(
            @PathVariable Integer projectId) {

        return ResponseEntity.ok(
                masterLayoutService.getByProjectId(projectId));
    }

    /**
     * Tìm kiếm mặt bằng theo tên hoặc mô tả.
     */
    @GetMapping("/search")
    public ResponseEntity<Page<MasterLayout>> search(
            @RequestParam String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                masterLayoutService.searchMasterLayouts(
                        keyword, page, size));
    }

    // Tạo mặt bằng.
    @PostMapping
    public ResponseEntity<MasterLayout> create(
            @RequestBody MasterLayout masterLayout) {

        MasterLayout created = masterLayoutService.createMasterLayout(masterLayout);

        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // Cập nhật mặt bằng.
    @PutMapping("/{id}")
    public ResponseEntity<MasterLayout> update(
            @PathVariable Integer id,
            @RequestBody MasterLayout masterLayout) {

        return ResponseEntity.ok(
                masterLayoutService.updateMasterLayout(id, masterLayout));
    }

    // Xóa mặt bằng.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {

        masterLayoutService.deleteMasterLayout(id);
        return ResponseEntity.noContent().build();
    }
}