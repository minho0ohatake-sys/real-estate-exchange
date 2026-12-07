
package com.devcamp.api.real_estate_backend.controller;

import java.io.IOException;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.devcamp.api.real_estate_backend.service.FileUploadService;

// REST API quản lý tải ảnh.
@RestController
@RequestMapping("/api/uploads")
public class FileUploadController {

    @Autowired
    private FileUploadService fileUploadService;

    // Tải một ảnh lên máy chủ.
    @PostMapping("/images")
    public ResponseEntity<?> uploadImage(
            @RequestParam("file") MultipartFile file) {

        try {
            String imageUrl = fileUploadService.uploadImage(file);

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(Map.of(
                            "message", "Tải ảnh lên thành công",
                            "url", imageUrl));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));

        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Không thể lưu ảnh lên máy chủ"));
        }
    }
}
