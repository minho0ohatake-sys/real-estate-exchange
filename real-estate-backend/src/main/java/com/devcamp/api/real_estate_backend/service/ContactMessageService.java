
package com.devcamp.api.real_estate_backend.service;

import java.time.LocalDateTime;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import com.devcamp.api.real_estate_backend.dto.ContactMessageRequest;
import com.devcamp.api.real_estate_backend.model.ContactMessage;
import com.devcamp.api.real_estate_backend.repository.ContactMessageRepository;

// Nghiệp vụ tin nhắn liên hệ.
@Service
public class ContactMessageService {

    private static final Pattern EMAIL_PATTERN = Pattern.compile(
            "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    @Autowired
    private ContactMessageRepository contactMessageRepository;

    @Autowired
    private NotificationService notificationService;

    /**
     * Lưu tin nhắn liên hệ và tạo thông báo cho ADMIN.
     */
    @Transactional
    public ContactMessage createMessage(ContactMessageRequest request) {
        validateRequest(request);

        ContactMessage contactMessage = new ContactMessage();
        contactMessage.setFullName(request.getFullName().trim());
        contactMessage.setEmail(request.getEmail().trim());
        contactMessage.setPhone(trimOrNull(request.getPhone()));
        contactMessage.setSubject(request.getSubject().trim());
        contactMessage.setMessage(request.getMessage().trim());
        contactMessage.setIsRead(false);
        contactMessage.setCreatedAt(LocalDateTime.now());

        ContactMessage saved = contactMessageRepository.save(contactMessage);

        notificationService.createContactMessageNotification(
                saved.getFullName(),
                saved.getSubject(),
                saved.getMessage(),
                saved.getId());

        return saved;
    }

    /**
     * Danh sách tin nhắn cho ADMIN, có tìm kiếm và phân trang.
     */
    public Page<ContactMessage> getMessages(
            int page, int size, String keyword) {

        validatePagination(page, size);

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by("id").descending());

        if (!StringUtils.hasText(keyword)) {
            return contactMessageRepository.findAll(pageable);
        }

        return contactMessageRepository.searchContactMessages(
                keyword.trim(), pageable);
    }

    public ContactMessage getMessageById(Integer id) {
        validateId(id);

        return contactMessageRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy tin nhắn liên hệ với ID: " + id));
    }

    /**
     * Đánh dấu tin nhắn đã đọc.
     */
    @Transactional
    public ContactMessage markRead(Integer id) {
        ContactMessage contactMessage = getMessageById(id);
        contactMessage.setIsRead(true);

        // Đồng bộ trạng thái đã đọc trên chuông thông báo admin.
        notificationService.markContactMessageNotificationRead(id);

        return contactMessageRepository.save(contactMessage);
    }

    // Xóa tin nhắn liên hệ.
    @Transactional
    public void deleteMessage(Integer id) {
        ContactMessage contactMessage = getMessageById(id);

        // Xóa thông báo trên chuông admin trước khi xóa tin nhắn.
        notificationService.deleteContactMessageNotifications(id);
        contactMessageRepository.delete(contactMessage);
    }

    public long countUnread() {
        return contactMessageRepository.countByIsReadFalse();
    }

    private void validateRequest(ContactMessageRequest request) {
        if (request == null) {
            throw new IllegalArgumentException(
                    "Dữ liệu liên hệ không được để trống");
        }

        if (!StringUtils.hasText(request.getFullName())) {
            throw new IllegalArgumentException(
                    "Vui lòng nhập họ và tên");
        }

        String fullName = request.getFullName().trim();

        if (fullName.length() > 100) {
            throw new IllegalArgumentException(
                    "Họ và tên không được vượt quá 100 ký tự");
        }

        if (!StringUtils.hasText(request.getEmail())) {
            throw new IllegalArgumentException(
                    "Vui lòng nhập email liên hệ");
        }

        String email = request.getEmail().trim();

        if (email.length() > 200) {
            throw new IllegalArgumentException(
                    "Email không được vượt quá 200 ký tự");
        }

        if (!EMAIL_PATTERN.matcher(email).matches()) {
            throw new IllegalArgumentException(
                    "Email không đúng định dạng");
        }

        if (request.getPhone() != null
                && request.getPhone().trim().length() > 20) {
            throw new IllegalArgumentException(
                    "Số điện thoại không được vượt quá 20 ký tự");
        }

        if (!StringUtils.hasText(request.getSubject())) {
            throw new IllegalArgumentException(
                    "Vui lòng chọn chủ đề liên hệ");
        }

        String subject = request.getSubject().trim();

        if (subject.length() > 200) {
            throw new IllegalArgumentException(
                    "Chủ đề không được vượt quá 200 ký tự");
        }

        if (!StringUtils.hasText(request.getMessage())) {
            throw new IllegalArgumentException(
                    "Vui lòng nhập nội dung cần liên hệ");
        }

        String message = request.getMessage().trim();

        if (message.length() > 2000) {
            throw new IllegalArgumentException(
                    "Nội dung liên hệ không được vượt quá 2000 ký tự");
        }
    }

    private void validatePagination(int page, int size) {
        if (page < 0) {
            throw new IllegalArgumentException(
                    "Page phải lớn hơn hoặc bằng 0");
        }

        if (size < 1 || size > 100) {
            throw new IllegalArgumentException(
                    "Size phải nằm trong khoảng 1 đến 100");
        }
    }

    private void validateId(Integer id) {
        if (id == null || id < 1) {
            throw new IllegalArgumentException(
                    "ID tin nhắn liên hệ không hợp lệ");
        }
    }

    private String trimOrNull(String value) {
        if (value == null) {
            return null;
        }

        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
