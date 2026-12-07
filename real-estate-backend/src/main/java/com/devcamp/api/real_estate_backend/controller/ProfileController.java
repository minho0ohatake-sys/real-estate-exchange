
package com.devcamp.api.real_estate_backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.devcamp.api.real_estate_backend.dto.ChangePasswordRequest;
import com.devcamp.api.real_estate_backend.dto.ProfileResponse;
import com.devcamp.api.real_estate_backend.dto.ProfileUpdateRequest;
import com.devcamp.api.real_estate_backend.service.ProfileService;

// REST API quản lý hồ sơ.
@RestController
@CrossOrigin
@RequestMapping("/api/profile")
public class ProfileController {

    @Autowired
    private ProfileService profileService;

    @GetMapping
    public ProfileResponse getCurrentProfile() {
        return profileService.getCurrentProfile();
    }

    // Cập nhật hồ sơ của tài khoản hiện tại.
    @PutMapping
    public ProfileResponse updateProfile(
            @RequestBody ProfileUpdateRequest request) {

        return profileService.updateProfile(request);
    }

    // Đổi mật khẩu của tài khoản hiện tại.
    @PutMapping("/password")
    public ResponseEntity<Void> changePassword(
            @RequestBody ChangePasswordRequest request) {

        profileService.changePassword(request);
        return ResponseEntity.noContent().build();
    }
}
