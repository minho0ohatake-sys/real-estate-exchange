
package com.devcamp.api.real_estate_backend.model;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Thông báo hiển thị trên chuông của người dùng hoặc quản trị viên.
 *
 * - recipientRole = USER: recipientId là mã nhân viên nhận thông báo.
 * - recipientRole = ADMIN: recipientId để trống, mọi ADMIN đều thấy.
 */
@Entity
@Table(name = "notifications")
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;
    // ID của người nhận thông báo
    @Column(name = "recipient_id")
    private Integer recipientId;
    // role người nhận
    @Column(name = "recipient_role", nullable = false, length = 20)
    private String recipientRole;
    // Loại thông báo
    @Column(name = "type", nullable = false, length = 50)
    private String type;

    @Column(name = "title", nullable = false, length = 255)
    private String title;
    // Nội dung thông báo
    @Column(name = "message", length = 2000)
    private String message;
    // Nội dung ghi chú
    @Column(name = "note_content", length = 2000)
    private String noteContent;
    // ID bất động sản
    @Column(name = "real_estate_id")
    private Integer realEstateId;
    // ID dự án (dùng cho thông báo duyệt/từ chối dự án)
    @Column(name = "project_id")
    private Integer projectId;
    // ID tin nhắn liên hệ
    @Column(name = "contact_message_id")
    private Integer contactMessageId;
    // ID của người đã thực hiện hành động tạo ra thông báo
    @Column(name = "actor_id")
    private Integer actorId;
    // Trạng thái đã đọc
    @Column(name = "is_read", nullable = false)
    private Boolean isRead = false;
    // thời điểm thông báo được tạo
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public Notification() {
    }

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public Integer getRecipientId() {
        return recipientId;
    }

    public void setRecipientId(Integer recipientId) {
        this.recipientId = recipientId;
    }

    public String getRecipientRole() {
        return recipientRole;
    }

    public void setRecipientRole(String recipientRole) {
        this.recipientRole = recipientRole;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getNoteContent() {
        return noteContent;
    }

    public void setNoteContent(String noteContent) {
        this.noteContent = noteContent;
    }

    public Integer getProjectId() {
        return projectId;
    }

    public void setProjectId(Integer projectId) {
        this.projectId = projectId;
    }

    public Integer getRealEstateId() {
        return realEstateId;
    }

    public void setRealEstateId(Integer realEstateId) {
        this.realEstateId = realEstateId;
    }

    public Integer getContactMessageId() {
        return contactMessageId;
    }

    public void setContactMessageId(Integer contactMessageId) {
        this.contactMessageId = contactMessageId;
    }

    public Integer getActorId() {
        return actorId;
    }

    public void setActorId(Integer actorId) {
        this.actorId = actorId;
    }

    public Boolean getIsRead() {
        return isRead;
    }

    public void setIsRead(Boolean isRead) {
        this.isRead = isRead;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
