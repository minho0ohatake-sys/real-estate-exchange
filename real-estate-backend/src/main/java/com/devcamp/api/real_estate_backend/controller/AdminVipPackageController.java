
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

import com.devcamp.api.real_estate_backend.dto.VipPackageRequest;
import com.devcamp.api.real_estate_backend.dto.VipPackageResponse;
import com.devcamp.api.real_estate_backend.service.AdminWalletVipService;

// REST API quản lý gói VIP.
@RestController
@CrossOrigin
@RequestMapping("/api/admin/vip-packages")
public class AdminVipPackageController {

    @Autowired
    private AdminWalletVipService adminWalletVipService;

    @GetMapping
    public Page<VipPackageResponse> getPackages(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return adminWalletVipService.getPackages(page, size);
    }

    // Tạo gói VIP.
    @PostMapping
    public ResponseEntity<VipPackageResponse> createPackage(
            @RequestBody(required = false) VipPackageRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminWalletVipService.createPackage(request));
    }

    // Cập nhật gói VIP.
    @PutMapping("/{id}")
    public VipPackageResponse updatePackage(
            @PathVariable Integer id,
            @RequestBody(required = false) VipPackageRequest request) {

        return adminWalletVipService.updatePackage(id, request);
    }

    // Xóa gói VIP.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePackage(
            @PathVariable Integer id) {

        adminWalletVipService.deletePackage(id);
        return ResponseEntity.noContent().build();
    }
}
