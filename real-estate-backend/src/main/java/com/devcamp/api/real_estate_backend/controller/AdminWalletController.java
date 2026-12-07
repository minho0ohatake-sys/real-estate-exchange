
package com.devcamp.api.real_estate_backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.devcamp.api.real_estate_backend.dto.AdminWalletResponse;
import com.devcamp.api.real_estate_backend.dto.AdminWalletVipStatsResponse;
import com.devcamp.api.real_estate_backend.dto.WalletAdjustRequest;
import com.devcamp.api.real_estate_backend.service.AdminWalletVipService;

// REST API quản lý ví.
@RestController
@CrossOrigin
@RequestMapping("/api/admin/wallets")
public class AdminWalletController {

    @Autowired
    private AdminWalletVipService adminWalletVipService;

    @GetMapping
    public Page<AdminWalletResponse> getWallets(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String keyword) {

        return adminWalletVipService.getWallets(page, size, keyword);
    }

    // Lấy số liệu thống kê tổng quan.
    @GetMapping("/stats")
    public AdminWalletVipStatsResponse getStats() {
        return adminWalletVipService.getStats();
    }

    // Điều chỉnh số dư ví của người dùng.
    @PostMapping("/{employeeId}/adjust")
    public AdminWalletResponse adjustWallet(
            @PathVariable Integer employeeId,
            @RequestBody(required = false) WalletAdjustRequest request) {

        return adminWalletVipService.adjustWallet(
                employeeId, request);
    }
}
