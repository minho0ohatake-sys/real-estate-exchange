
package com.devcamp.api.real_estate_backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.devcamp.api.real_estate_backend.model.Notification;

// Truy vấn dữ liệu thông báo.
public interface NotificationRepository
        extends JpaRepository<Notification, Integer> {

    // Tìm đơn thanh toán theo điều kiện.
    List<Notification> findByRecipientRoleAndRecipientIdOrderByCreatedAtDesc(
            String recipientRole,
            Integer recipientId,
            Pageable pageable);

    // Tìm đơn thanh toán theo điều kiện.
    List<Notification> findByRecipientRoleAndRecipientIdIsNullOrderByCreatedAtDesc(
            String recipientRole,
            Pageable pageable);

    // Đếm số lượng thông báo theo điều kiện.
    long countByRecipientRoleAndRecipientIdAndIsReadFalse(
            String recipientRole,
            Integer recipientId);

    // Đếm số lượng thông báo theo điều kiện.
    long countByRecipientRoleAndRecipientIdIsNullAndIsReadFalse(
            String recipientRole);

    // Tìm bất động sản.
    Optional<Notification> findFirstByTypeAndActorIdAndRealEstateIdOrderByCreatedAtDesc(
            String type,
            Integer actorId,
            Integer realEstateId);

    @Modifying
    @Query("""
            UPDATE Notification n
            SET n.isRead = true
            WHERE n.recipientRole = :role
              AND n.recipientId = :recipientId
              AND n.isRead = false
            """)
    int markAllReadForUser(
            @Param("role") String role,
            @Param("recipientId") Integer recipientId);

    @Modifying
    @Query("""
            UPDATE Notification n
            SET n.isRead = true
            WHERE n.recipientRole = :role
              AND n.recipientId IS NULL
              AND n.isRead = false
            """)
    int markAllReadForRole(@Param("role") String role);

    // Xóa thông báo khi tin nhắn liên hệ tương ứng bị xóa.
    @Modifying
    @Query("""
            DELETE FROM Notification n
            WHERE n.contactMessageId = :contactMessageId
            """)
    int deleteByContactMessageId(
            @Param("contactMessageId") Integer contactMessageId);

    // Đánh dấu thông báo đã đọc khi ADMIN xem tin nhắn liên hệ.
    @Modifying
    @Query("""
            UPDATE Notification n
            SET n.isRead = true
            WHERE n.contactMessageId = :contactMessageId
              AND n.isRead = false
            """)
    int markReadByContactMessageId(
            @Param("contactMessageId") Integer contactMessageId);
}
