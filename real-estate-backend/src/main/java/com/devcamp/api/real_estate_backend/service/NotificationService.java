
package com.devcamp.api.real_estate_backend.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import com.devcamp.api.real_estate_backend.dto.NotificationBellResponse;
import com.devcamp.api.real_estate_backend.dto.PendingRealEstateNotice;
import com.devcamp.api.real_estate_backend.model.Employee;
import com.devcamp.api.real_estate_backend.model.Notification;
import com.devcamp.api.real_estate_backend.model.RealEstate;
import com.devcamp.api.real_estate_backend.repository.EmployeeRepository;
import com.devcamp.api.real_estate_backend.repository.NotificationRepository;
import com.devcamp.api.real_estate_backend.repository.RealEstateRepository;

// Nghiệp vụ thông báo.
@Service
public class NotificationService {

    private static final String ROLE_ADMIN = "ADMIN";
    private static final String ROLE_HOME_SELLER = "HOME_SELLER";
    private static final String ROLE_CUSTOMER = "CUSTOMER";
    private static final String TYPE_INTEREST_NOTE = "INTEREST_NOTE";
    private static final int BELL_LIMIT = 10;
    private static final int PENDING_PREVIEW_LIMIT = 5;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private RealEstateRepository realEstateRepository;

    @Autowired
    private EmployeeRepository employeeRepository;

    @Autowired
    private EmployeeScopeService employeeScopeService;

    /**
     * Tạo thông báo cho người dùng khi tin đăng được duyệt hoặc bị từ chối.
     */
    @Transactional
    public void createUserNotification(
            Integer recipientId,
            String type,
            String title,
            String message,
            Integer realEstateId) {

        if (recipientId == null) {
            return;
        }

        Notification notification = new Notification();
        notification.setRecipientId(recipientId);
        notification.setRecipientRole(resolveRecipientRole(recipientId));
        notification.setType(type);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setRealEstateId(realEstateId);
        notification.setIsRead(false);
        notification.setCreatedAt(LocalDateTime.now());

        notificationRepository.save(notification);
    }

    /**
     * Tạo thông báo cho chủ dự án khi dự án được duyệt hoặc bị từ chối.
     */
    @Transactional
    public void createProjectNotification(
            Integer recipientId,
            String type,
            String title,
            String message,
            Integer projectId) {

        if (recipientId == null) {
            return;
        }

        Notification notification = new Notification();
        notification.setRecipientId(recipientId);
        notification.setRecipientRole(resolveRecipientRole(recipientId));
        notification.setType(type);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setProjectId(projectId);
        notification.setIsRead(false);
        notification.setCreatedAt(LocalDateTime.now());

        notificationRepository.save(notification);
    }

    /**
     * Tạo thông báo cho ADMIN khi HomeSeller gửi dự án mới chờ duyệt.
     */
    @Transactional
    public void createPendingProjectNotification(
            Integer projectId,
            String projectName,
            Integer actorId) {

        Notification notification = new Notification();
        notification.setRecipientRole(ROLE_ADMIN);
        notification.setType("PROJECT_PENDING");
        notification.setTitle("Dự án mới chờ duyệt");
        notification.setMessage(
                "Có dự án mới \"" + projectName
                        + "\" đang chờ duyệt.");
        notification.setProjectId(projectId);
        notification.setActorId(actorId);
        notification.setIsRead(false);
        notification.setCreatedAt(LocalDateTime.now());

        notificationRepository.save(notification);
    }

    /**
     * Tạo thông báo cho ADMIN khi có tin nhắn liên hệ mới.
     */
    @Transactional
    public void createContactMessageNotification(
            String fullName,
            String subject,
            String message,
            Integer contactMessageId) {

        Notification notification = new Notification();
        notification.setRecipientRole(ROLE_ADMIN);
        notification.setType("CONTACT_MESSAGE");
        notification.setTitle("Tin nhắn liên hệ mới");
        notification.setMessage(
                fullName + " đã gửi liên hệ với chủ đề \"" + subject + "\".");
        notification.setNoteContent(message);
        notification.setContactMessageId(contactMessageId);
        notification.setIsRead(false);
        notification.setCreatedAt(LocalDateTime.now());

        notificationRepository.save(notification);
    }

    /**
     * Xóa thông báo gắn với tin nhắn liên hệ đã bị xóa.
     */
    @Transactional
    public void deleteContactMessageNotifications(
            Integer contactMessageId) {

        if (contactMessageId == null) {
            return;
        }

        notificationRepository.deleteByContactMessageId(
                contactMessageId);
    }

    /**
     * Đánh dấu thông báo liên hệ đã đọc khi ADMIN mở tin nhắn.
     */
    @Transactional
    public void markContactMessageNotificationRead(
            Integer contactMessageId) {

        if (contactMessageId == null) {
            return;
        }

        notificationRepository.markReadByContactMessageId(
                contactMessageId);
    }

    /**
     * Lưu ghi chú quan tâm của người dùng và tạo thông báo cho ADMIN.
     * Nếu người dùng sửa lại ghi chú cho cùng một tin, thông báo cũ
     * được cập nhật thay vì tạo trùng.
     */
    @Transactional
    public void saveInterestNote(Integer realEstateId, String note) {
        Integer employeeId = getCurrentEmployeeId();

        if (realEstateId == null || realEstateId < 1) {
            throw new IllegalArgumentException(
                    "ID bất động sản không hợp lệ");
        }

        if (!StringUtils.hasText(note)) {
            throw new IllegalArgumentException(
                    "Vui lòng nhập nội dung ghi chú quan tâm");
        }

        String noteContent = note.trim();

        if (noteContent.length() > 2000) {
            throw new IllegalArgumentException(
                    "Ghi chú quan tâm không được vượt quá 2000 ký tự");
        }

        RealEstate property = realEstateRepository
                .findByIdAndIsDeletedFalse(realEstateId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy bất động sản"));

        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Không tìm thấy tài khoản đang đăng nhập"));

        String fullName = getFullName(employee);
        String propertyTitle = getPropertyTitle(property);

        String message = fullName
                + " đã ghi chú quan tâm cho tin \""
                + propertyTitle
                + "\".";

        Optional<Notification> existing = notificationRepository
                .findFirstByTypeAndActorIdAndRealEstateIdOrderByCreatedAtDesc(
                        TYPE_INTEREST_NOTE,
                        employeeId,
                        realEstateId);

        Notification notification = existing.orElseGet(Notification::new);

        if (notification.getId() == null) {
            notification.setRecipientRole(ROLE_ADMIN);
            notification.setType(TYPE_INTEREST_NOTE);
            notification.setActorId(employeeId);
            notification.setRealEstateId(realEstateId);
        }

        notification.setTitle("Khách hàng quan tâm tin đăng");
        notification.setMessage(message);
        notification.setNoteContent(noteContent);
        notification.setIsRead(false);
        notification.setCreatedAt(LocalDateTime.now());

        notificationRepository.save(notification);
    }

    /**
     * Lấy dữ liệu chuông thông báo theo vai trò đang đăng nhập.
     * ADMIN thấy thêm số tin đang chờ duyệt và danh sách rút gọn.
     */
    public NotificationBellResponse getBell() {
        Integer employeeId = getCurrentEmployeeId();
        boolean admin = isAdmin();
        boolean homeSeller = isHomeSeller();

        List<Notification> notifications;
        long unreadCount;
        long pendingCount = 0;
        List<PendingRealEstateNotice> pendingRealEstates = List.of();

        if (admin || homeSeller) {
            boolean allCreators = admin;
            List<Integer> creatorIds = allCreators
                    ? List.of(-1)
                    : employeeScopeService.getSellerScopeIds(employeeId);

            if (admin) {
                notifications = notificationRepository
                        .findByRecipientRoleAndRecipientIdIsNullOrderByCreatedAtDesc(
                                ROLE_ADMIN,
                                PageRequest.of(0, BELL_LIMIT));

                unreadCount = notificationRepository
                        .countByRecipientRoleAndRecipientIdIsNullAndIsReadFalse(
                                ROLE_ADMIN);
            } else {
                notifications = notificationRepository
                        .findByRecipientRoleAndRecipientIdOrderByCreatedAtDesc(
                                ROLE_HOME_SELLER,
                                employeeId,
                                PageRequest.of(0, BELL_LIMIT));

                unreadCount = notificationRepository
                        .countByRecipientRoleAndRecipientIdAndIsReadFalse(
                                ROLE_HOME_SELLER,
                                employeeId);
            }

            pendingCount = realEstateRepository.countPendingForStaff(
                    allCreators, creatorIds);

            unreadCount += pendingCount;

            pendingRealEstates = getPendingRealEstates(
                    allCreators, creatorIds);
        } else {
            notifications = notificationRepository
                    .findByRecipientRoleAndRecipientIdOrderByCreatedAtDesc(
                            ROLE_CUSTOMER,
                            employeeId,
                            PageRequest.of(0, BELL_LIMIT));

            unreadCount = notificationRepository
                    .countByRecipientRoleAndRecipientIdAndIsReadFalse(
                            ROLE_CUSTOMER,
                            employeeId);
        }

        return new NotificationBellResponse(
                unreadCount,
                pendingCount,
                pendingRealEstates,
                notifications);
    }

    /**
     * Đánh dấu một thông báo là đã đọc.
     */
    @Transactional
    public void markRead(Integer notificationId) {
        if (notificationId == null || notificationId < 1) {
            throw new IllegalArgumentException(
                    "ID thông báo không hợp lệ");
        }

        Notification notification = notificationRepository
                .findById(notificationId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy thông báo"));

        Integer employeeId = getCurrentEmployeeId();

        if (isAdmin()) {
            if (!ROLE_ADMIN.equals(notification.getRecipientRole())
                    || notification.getRecipientId() != null) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Bạn không có quyền đọc thông báo này");
            }
        } else if (isHomeSeller()) {
            if (!ROLE_HOME_SELLER.equals(
                    notification.getRecipientRole())
                    || !employeeId.equals(notification.getRecipientId())) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Bạn không có quyền đọc thông báo này");
            }
        } else if (!ROLE_CUSTOMER.equals(
                notification.getRecipientRole())
                || !employeeId.equals(notification.getRecipientId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Bạn không có quyền đọc thông báo này");
        }

        notification.setIsRead(true);
        notificationRepository.save(notification);
    }

    /**
     * Đánh dấu toàn bộ thông báo của người dùng hiện tại là đã đọc.
     */
    @Transactional
    public void markAllRead() {
        Integer employeeId = getCurrentEmployeeId();

        if (isAdmin()) {
            notificationRepository.markAllReadForRole(ROLE_ADMIN);
        } else if (isHomeSeller()) {
            notificationRepository.markAllReadForUser(
                    ROLE_HOME_SELLER, employeeId);
        } else {
            notificationRepository.markAllReadForUser(
                    ROLE_CUSTOMER, employeeId);
        }
    }

    private List<PendingRealEstateNotice> getPendingRealEstates(
            boolean allCreators,
            List<Integer> creatorIds) {

        Page<RealEstate> page = realEstateRepository.findPendingForStaff(
                allCreators,
                creatorIds,
                PageRequest.of(
                        0,
                        PENDING_PREVIEW_LIMIT,
                        Sort.by("id").descending()));

        return page.getContent().stream()
                .map(property -> new PendingRealEstateNotice(
                        property.getId(),
                        property.getTitle(),
                        property.getAddress(),
                        property.getCreateBy(),
                        property.getDateCreate()))
                .toList();
    }

    private String resolveRecipientRole(Integer employeeId) {
        if (employeeId == null) {
            return ROLE_CUSTOMER;
        }

        return employeeRepository.findById(employeeId)
                .map(employee -> {
                    if (Integer.valueOf(2).equals(
                            employee.getUserLevel())) {
                        return ROLE_ADMIN;
                    }

                    if (Integer.valueOf(1).equals(
                            employee.getUserLevel())) {
                        return ROLE_HOME_SELLER;
                    }

                    return ROLE_CUSTOMER;
                })
                .orElse(ROLE_CUSTOMER);
    }

    private String getFullName(Employee employee) {
        String lastName = employee.getLastName() == null
                ? ""
                : employee.getLastName();
        String firstName = employee.getFirstName() == null
                ? ""
                : employee.getFirstName();

        String fullName = (lastName + " " + firstName).trim();

        if (!fullName.isEmpty()) {
            return fullName;
        }

        return employee.getUsername() == null
                ? "Người dùng"
                : employee.getUsername();
    }

    private String getPropertyTitle(RealEstate property) {
        if (StringUtils.hasText(property.getTitle())) {
            return property.getTitle();
        }

        return "Bất động sản #" + property.getId();
    }

    private Integer getCurrentEmployeeId() {
        Authentication authentication = SecurityContextHolder
                .getContext()
                .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || !(authentication.getPrincipal() instanceof Integer)) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Vui lòng đăng nhập");
        }

        return (Integer) authentication.getPrincipal();
    }

    private boolean isAdmin() {
        Authentication authentication = SecurityContextHolder
                .getContext()
                .getAuthentication();

        return authentication != null
                && authentication.getAuthorities().stream()
                        .map(GrantedAuthority::getAuthority)
                        .anyMatch("ROLE_ADMIN"::equals);
    }

    private boolean isHomeSeller() {
        Authentication authentication = SecurityContextHolder
                .getContext()
                .getAuthentication();

        return authentication != null
                && authentication.getAuthorities().stream()
                        .map(GrantedAuthority::getAuthority)
                        .anyMatch("ROLE_HOME_SELLER"::equals);
    }
}
