
package com.devcamp.api.real_estate_backend.controller;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.devcamp.api.real_estate_backend.dto.PostQuotaResponse;
import com.devcamp.api.real_estate_backend.dto.RealEstateContactResponse;
import com.devcamp.api.real_estate_backend.model.RealEstate;
import com.devcamp.api.real_estate_backend.service.PostQuotaService;
import com.devcamp.api.real_estate_backend.service.RealEstateService;

// REST API quản lý bất động sản.
@RestController
@CrossOrigin
@RequestMapping("/api/real-estates")
public class RealEstateController {

    @Autowired
    private RealEstateService realEstateService;

    @Autowired
    private PostQuotaService postQuotaService;

    @GetMapping
    public Page<RealEstate> getRealEstates(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        if (page < 0 || size < 1 || size > 100) {
            throw new IllegalArgumentException(
                    "page phải >= 0, size phải từ 1 đến 100");
        }

        return realEstateService.getRealEstates(
                PageRequest.of(page, size));
    }

    // Tìm kiếm bất động sản theo nhiều tiêu chí.
    @GetMapping("/search")
    public Page<RealEstate> searchRealEstates(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long minPrice,
            @RequestParam(required = false) Long maxPrice,
            @RequestParam(required = false) Integer type,
            @RequestParam(required = false) Integer request,
            @RequestParam(required = false) Integer provinceId,
            @RequestParam(required = false) BigDecimal minAcreage,
            @RequestParam(required = false) BigDecimal maxAcreage,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return realEstateService.searchRealEstates(
                keyword, minPrice, maxPrice,
                type, request, provinceId,
                minAcreage, maxAcreage,
                page, size);
    }

    // Danh sách tin mới nhất đã duyệt, dùng cho trang chủ.
    @GetMapping("/latest")
    public List<RealEstate> getLatestRealEstates(
            @RequestParam(defaultValue = "6") int limit) {

        if (limit < 1 || limit > 20) {
            throw new IllegalArgumentException(
                    "limit phải từ 1 đến 20");
        }

        return realEstateService.getLatestRealEstates(limit);
    }

    @GetMapping("/{id}")
    public RealEstate getRealEstateById(
            @PathVariable Integer id) {

        return realEstateService.getRealEstateById(id);
    }

    // Tạo tin đăng bất động sản mới.
    @PostMapping
    public RealEstate createRealEstate(
            @RequestBody RealEstate realEstate) {

        return realEstateService.createRealEstate(realEstate);
    }

    // Cập nhật tin đăng bất động sản.
    @PutMapping("/{id}")
    public RealEstate updateRealEstate(
            @PathVariable Integer id,
            @RequestBody RealEstate realEstate) {

        return realEstateService.updateRealEstate(id, realEstate);
    }

    // Xóa tin đăng bất động sản.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRealEstate(
            @PathVariable Integer id) {

        realEstateService.softDeleteRealEstate(id);

        return ResponseEntity.noContent().build();
    }

    // Lấy email liên hệ của người đăng tin.
    @GetMapping("/{id}/contact")
    public RealEstateContactResponse getRealEstateContact(
            @PathVariable Integer id) {

        return realEstateService.getRealEstateContact(id);
    }

    // tạo API lấy bài đăng của tài khoản hiện tại
    @GetMapping("/my")
    public Page<RealEstate> getMyRealEstates(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "9") int size) {

        if (page < 0 || size < 1 || size > 100) {
            throw new IllegalArgumentException(
                    "page phải >= 0, size phải từ 1 đến 100");
        }

        return realEstateService.getMyRealEstates(
                PageRequest.of(
                        page,
                        size,
                        Sort.by("id").descending()));
    }

    @GetMapping("/post-quota")
    public PostQuotaResponse getPostQuota() {
        return postQuotaService.getQuota();
    }

    // Lấy danh sách tin đã xóa mềm của tài khoản hiện tại.
    // ADMIN xem toàn bộ, USER chỉ xem tin của mình.
    @GetMapping("/trash")
    public Page<RealEstate> getDeletedRealEstates(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        if (page < 0 || size < 1 || size > 100) {
            throw new IllegalArgumentException(
                    "page phải >= 0, size phải từ 1 đến 100");
        }

        return realEstateService.getDeletedRealEstates(
                PageRequest.of(
                        page,
                        size,
                        Sort.by("id").descending()));
    }

    // Khôi phục tin từ thùng rác.
    @PatchMapping("/{id}/restore")
    public RealEstate restoreRealEstate(
            @PathVariable Integer id) {

        return realEstateService.restoreRealEstate(id);
    }

    // Xóa vĩnh viễn tin đã nằm trong thùng rác.
    @DeleteMapping("/{id}/permanent")
    public ResponseEntity<Void> hardDeleteRealEstate(
            @PathVariable Integer id) {

        realEstateService.hardDeleteRealEstate(id);

        return ResponseEntity.noContent().build();
    }

}
