
package com.devcamp.api.real_estate_backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.devcamp.api.real_estate_backend.dto.AdminVipSubscriptionResponse;
import com.devcamp.api.real_estate_backend.service.AdminWalletVipService;

// REST API quản lý đăng ký VIP.
@RestController
@CrossOrigin
@RequestMapping("/api/admin/vip-subscriptions")
public class AdminVipSubscriptionController {

    @Autowired
    private AdminWalletVipService adminWalletVipService;

    @GetMapping
    public Page<AdminVipSubscriptionResponse> getSubscriptions(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String keyword) {

        return adminWalletVipService.getSubscriptions(
                page, size, keyword);
    }

    @PatchMapping("/{id}/cancel")
    public AdminVipSubscriptionResponse cancelSubscription(
            @PathVariable Integer id) {

        return adminWalletVipService.cancelSubscription(id);
    }
}
