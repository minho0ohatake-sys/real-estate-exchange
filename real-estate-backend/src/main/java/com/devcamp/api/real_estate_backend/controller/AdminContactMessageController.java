
package com.devcamp.api.real_estate_backend.controller;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.devcamp.api.real_estate_backend.model.ContactMessage;
import com.devcamp.api.real_estate_backend.service.ContactMessageService;

// REST API quản lý tin nhắn liên hệ.
@RestController
@CrossOrigin
@RequestMapping("/api/admin/contact-messages")
public class AdminContactMessageController {

    @Autowired
    private ContactMessageService contactMessageService;

    /**
     * Danh sách tin nhắn liên hệ, hỗ trợ tìm kiếm và phân trang.
     */
    @GetMapping
    public ResponseEntity<Page<ContactMessage>> getContactMessages(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String keyword) {

        return ResponseEntity.ok(
                contactMessageService.getMessages(
                        page, size, keyword));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> getUnreadCount() {
        return ResponseEntity.ok(
                Map.of("unreadCount",
                        contactMessageService.countUnread()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ContactMessage> getContactMessageById(
            @PathVariable Integer id) {

        return ResponseEntity.ok(
                contactMessageService.getMessageById(id));
    }

    // Đánh dấu thông báo hoặc tin nhắn đã đọc.
    @PatchMapping("/{id}/read")
    public ResponseEntity<ContactMessage> markRead(
            @PathVariable Integer id) {

        return ResponseEntity.ok(
                contactMessageService.markRead(id));
    }

    // Xóa tin nhắn liên hệ.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteContactMessage(
            @PathVariable Integer id) {

        contactMessageService.deleteMessage(id);
        return ResponseEntity.noContent().build();
    }
}
