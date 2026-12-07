
package com.devcamp.api.real_estate_backend.controller;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.devcamp.api.real_estate_backend.model.RealEstate;
import com.devcamp.api.real_estate_backend.service.RealEstateService;

// REST API quản lý bất động sản.
@RestController
@RequestMapping("/api/admin/real-estates")
public class AdminRealEstateController {

    @Autowired
    private RealEstateService realEstateService;

    /**
     * Danh sách tin dành cho trang quản lý của ADMIN/HOME_SELLER.
     * GET /api/admin/real-estates
     */
    @GetMapping
    public Page<RealEstate> getStaffRealEstates(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Integer provinceId,
            @RequestParam(required = false) Integer type,
            @RequestParam(required = false) Integer request,
            @RequestParam(defaultValue = "desc") String sortDirection) {

        return realEstateService.getStaffRealEstates(
                keyword,
                status,
                provinceId,
                type,
                request,
                page,
                size,
                sortDirection);
    }

    /**
     * Lấy danh sách tin đang chờ duyệt.
     * GET /api/admin/real-estates/pending
     */
    @GetMapping("/pending")
    public Page<RealEstate> getPendingRealEstates(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        if (page < 0 || size < 1 || size > 100) {
            throw new IllegalArgumentException(
                    "page phải >= 0, size phải từ 1 đến 100");
        }

        return realEstateService.getPendingRealEstates(
                PageRequest.of(
                        page,
                        size,
                        Sort.by("id").descending()));
    }

    /**
     * Duyệt tin bất động sản.
     * PATCH /api/admin/real-estates/{id}/approve
     */
    @PatchMapping("/{id}/approve")
    public RealEstate approveRealEstate(
            @PathVariable Integer id) {

        return realEstateService.approveRealEstate(id);
    }

    /**
     * Từ chối tin bất động sản.
     * PATCH /api/admin/real-estates/{id}/reject
     *
     * JSON body: {"reason": "Lý do từ chối"}
     */
    @PatchMapping("/{id}/reject")
    public RealEstate rejectRealEstate(
            @PathVariable Integer id,
            @RequestBody(required = false) Map<String, String> body) {

        String reason = body == null ? null : body.get("reason");

        return realEstateService.rejectRealEstate(id, reason);
    }
}
