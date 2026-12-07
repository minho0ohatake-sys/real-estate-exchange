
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

import com.devcamp.api.real_estate_backend.model.ConstructionContractor;
import com.devcamp.api.real_estate_backend.service.ConstructionContractorService;

// REST API quản lý nhà thầu xây dựng.
@RestController
@CrossOrigin
@RequestMapping("/api/construction-contractors")
public class ConstructionContractorController {

    @Autowired
    private ConstructionContractorService constructionContractorService;

    @GetMapping
    public ResponseEntity<Page<ConstructionContractor>> getAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                constructionContractorService
                        .getConstructionContractors(page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ConstructionContractor> getById(
            @PathVariable Integer id) {

        return ResponseEntity.ok(
                constructionContractorService
                        .getConstructionContractorById(id));
    }

    // Tìm kiếm nhà thầu xây dựng.
    @GetMapping("/search")
    public ResponseEntity<Page<ConstructionContractor>> search(
            @RequestParam String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                constructionContractorService
                        .searchConstructionContractors(keyword, page, size));
    }

    // Tạo nhà thầu xây dựng.
    @PostMapping
    public ResponseEntity<ConstructionContractor> create(
            @RequestBody ConstructionContractor contractor) {

        ConstructionContractor created = constructionContractorService
                .createConstructionContractor(contractor);

        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // Cập nhật nhà thầu xây dựng.
    @PutMapping("/{id}")
    public ResponseEntity<ConstructionContractor> update(
            @PathVariable Integer id,
            @RequestBody ConstructionContractor contractor) {

        return ResponseEntity.ok(
                constructionContractorService
                        .updateConstructionContractor(id, contractor));
    }

    // Xóa nhà thầu xây dựng.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {

        constructionContractorService
                .deleteConstructionContractor(id);

        return ResponseEntity.noContent().build();
    }
}
