
package com.devcamp.api.real_estate_backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.devcamp.api.real_estate_backend.dto.InterestNoteRequest;
import com.devcamp.api.real_estate_backend.service.NotificationService;

// REST API quản lý Interest.
@RestController
@CrossOrigin
@RequestMapping("/api/interests")
public class InterestController {

    @Autowired
    private NotificationService notificationService;

    /**
     * Lưu ghi chú quan tâm của người dùng cho một bất động sản.
     * Ghi chú này đồng thời tạo thông báo cho ADMIN.
     */
    @PutMapping("/{realEstateId}")
    public ResponseEntity<Void> saveInterestNote(
            @PathVariable Integer realEstateId,
            @RequestBody(required = false) InterestNoteRequest request) {

        notificationService.saveInterestNote(
                realEstateId,
                request == null ? null : request.getNote());

        return ResponseEntity.noContent().build();
    }
}
