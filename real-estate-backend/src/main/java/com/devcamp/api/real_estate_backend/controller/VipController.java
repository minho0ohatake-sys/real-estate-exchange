
package com.devcamp.api.real_estate_backend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.devcamp.api.real_estate_backend.dto.VipPackageResponse;
import com.devcamp.api.real_estate_backend.dto.VipPurchaseResponse;
import com.devcamp.api.real_estate_backend.dto.VipStatusResponse;
import com.devcamp.api.real_estate_backend.service.VipService;

// REST API quản lý VIP.
@RestController
@CrossOrigin
@RequestMapping("/api/vip")
public class VipController {

    @Autowired
    private VipService vipService;

    // Danh sách gói VIP đang bán, công khai.
    @GetMapping("/packages")
    public List<VipPackageResponse> getActivePackages() {
        return vipService.getActivePackages();
    }

    @GetMapping("/my")
    public VipStatusResponse getMyVip() {
        return vipService.getMyVip();
    }

    // Mua VIP.
    @PostMapping("/packages/{packageId}/purchase")
    public VipPurchaseResponse purchase(
            @PathVariable Integer packageId) {

        return vipService.purchase(packageId);
    }
}
