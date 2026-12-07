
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

import com.devcamp.api.real_estate_backend.model.DesignUnit;
import com.devcamp.api.real_estate_backend.service.DesignUnitService;

// REST API quản lý đơn vị thiết kế.
@RestController
@CrossOrigin
@RequestMapping("/api/design-units")
public class DesignUnitController {

    @Autowired
    private DesignUnitService designUnitService;

    @GetMapping
    public ResponseEntity<Page<DesignUnit>> getAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                designUnitService.getDesignUnits(page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<DesignUnit> getById(
            @PathVariable Integer id) {

        return ResponseEntity.ok(
                designUnitService.getDesignUnitById(id));
    }

    // Tìm kiếm đơn vị thiết kế.
    @GetMapping("/search")
    public ResponseEntity<Page<DesignUnit>> search(
            @RequestParam String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                designUnitService.searchDesignUnits(keyword, page, size));
    }

    // Tạo đơn vị thiết kế.
    @PostMapping
    public ResponseEntity<DesignUnit> create(
            @RequestBody DesignUnit designUnit) {

        DesignUnit created = designUnitService.createDesignUnit(designUnit);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(created);
    }

    // Cập nhật đơn vị thiết kế.
    @PutMapping("/{id}")
    public ResponseEntity<DesignUnit> update(
            @PathVariable Integer id,
            @RequestBody DesignUnit designUnit) {

        return ResponseEntity.ok(
                designUnitService.updateDesignUnit(id, designUnit));
    }

    // Xóa đơn vị thiết kế.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {

        designUnitService.deleteDesignUnit(id);
        return ResponseEntity.noContent().build();
    }
}
