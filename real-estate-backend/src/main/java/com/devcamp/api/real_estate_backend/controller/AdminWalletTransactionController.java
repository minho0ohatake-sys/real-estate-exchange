
package com.devcamp.api.real_estate_backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.devcamp.api.real_estate_backend.dto.AdminWalletTransactionResponse;
import com.devcamp.api.real_estate_backend.service.AdminWalletVipService;

// REST API quản lý giao dịch ví.
@RestController
@CrossOrigin
@RequestMapping("/api/admin/wallet-transactions")
public class AdminWalletTransactionController {

    @Autowired
    private AdminWalletVipService adminWalletVipService;

    @GetMapping
    public Page<AdminWalletTransactionResponse> getTransactions(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String keyword) {

        return adminWalletVipService.getTransactions(
                page, size, keyword);
    }
}
