
package com.devcamp.api.real_estate_backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.devcamp.api.real_estate_backend.dto.NotificationBellResponse;
import com.devcamp.api.real_estate_backend.service.NotificationService;

// REST API quản lý thông báo.
@RestController
@CrossOrigin
@RequestMapping("/api/notifications")
public class NotificationController {

    @Autowired
    private NotificationService notificationService;

    @GetMapping("/bell")
    public NotificationBellResponse getBell() {
        return notificationService.getBell();
    }

    // Đánh dấu thông báo hoặc tin nhắn đã đọc.
    @PatchMapping("/{id}/read")
    public ResponseEntity<Void> markRead(@PathVariable Integer id) {
        notificationService.markRead(id);
        return ResponseEntity.noContent().build();
    }

    // Đánh dấu tất cả thông báo đã đọc.
    @PatchMapping("/read-all")
    public ResponseEntity<Void> markAllRead() {
        notificationService.markAllRead();
        return ResponseEntity.noContent().build();
    }
}
