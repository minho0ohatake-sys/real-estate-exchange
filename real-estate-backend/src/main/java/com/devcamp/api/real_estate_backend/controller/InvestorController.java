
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

import com.devcamp.api.real_estate_backend.model.Investor;
import com.devcamp.api.real_estate_backend.service.InvestorService;

// REST API quản lý chủ đầu tư.
@RestController
@CrossOrigin
@RequestMapping("/api/investors")
public class InvestorController {

    @Autowired
    private InvestorService investorService;

    @GetMapping
    public ResponseEntity<Page<Investor>> getInvestors(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                investorService.getInvestors(page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Investor> getInvestorById(
            @PathVariable Integer id) {

        return ResponseEntity.ok(
                investorService.getInvestorById(id));
    }

    // Tìm kiếm chủ đầu tư.
    @GetMapping("/search")
    public ResponseEntity<Page<Investor>> searchInvestors(
            @RequestParam String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                investorService.searchInvestors(keyword, page, size));
    }

    // Tạo chủ đầu tư.
    @PostMapping
    public ResponseEntity<Investor> createInvestor(
            @RequestBody Investor investor) {

        Investor createdInvestor = investorService.createInvestor(investor);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(createdInvestor);
    }

    // Cập nhật chủ đầu tư.
    @PutMapping("/{id}")
    public ResponseEntity<Investor> updateInvestor(
            @PathVariable Integer id,
            @RequestBody Investor investor) {

        return ResponseEntity.ok(
                investorService.updateInvestor(id, investor));
    }

    // Xóa chủ đầu tư.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteInvestor(
            @PathVariable Integer id) {

        investorService.deleteInvestor(id);
        return ResponseEntity.noContent().build();
    }
}
