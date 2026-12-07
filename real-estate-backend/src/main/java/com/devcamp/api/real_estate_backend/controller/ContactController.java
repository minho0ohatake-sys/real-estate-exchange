
package com.devcamp.api.real_estate_backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.devcamp.api.real_estate_backend.dto.ContactMessageRequest;
import com.devcamp.api.real_estate_backend.model.ContactMessage;
import com.devcamp.api.real_estate_backend.service.ContactMessageService;

// REST API quản lý Contact.
@RestController
@CrossOrigin
@RequestMapping("/api/contact")
public class ContactController {

    @Autowired
    private ContactMessageService contactMessageService;

    /**
     * Nhận tin nhắn từ form Liên hệ. API công khai, không cần đăng nhập.
     */
    @PostMapping
    public ResponseEntity<ContactMessage> createContactMessage(
            @RequestBody(required = false) ContactMessageRequest request) {

        ContactMessage created = contactMessageService
                .createMessage(request);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(created);
    }
}
