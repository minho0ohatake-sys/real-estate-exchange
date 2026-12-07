
package com.devcamp.api.real_estate_backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.devcamp.api.real_estate_backend.model.ContactMessage;

// Truy vấn dữ liệu tin nhắn liên hệ.
public interface ContactMessageRepository
        extends JpaRepository<ContactMessage, Integer> {

    // Đếm số lượng tin nhắn liên hệ theo điều kiện.
    long countByIsReadFalse();

    // Tìm theo tên, email, số điện thoại, chủ đề hoặc nội dung.
    @Query("""
            SELECT c FROM ContactMessage c
            WHERE LOWER(c.fullName) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(c.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(c.phone) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(c.subject) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(c.message) LIKE LOWER(CONCAT('%', :keyword, '%'))
            """)
    Page<ContactMessage> searchContactMessages(
            @Param("keyword") String keyword,
            Pageable pageable);
}
