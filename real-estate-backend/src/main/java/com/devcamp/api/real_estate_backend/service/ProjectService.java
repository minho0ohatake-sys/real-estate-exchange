package com.devcamp.api.real_estate_backend.service;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.devcamp.api.real_estate_backend.dto.ProjectLookupResponse;
import com.devcamp.api.real_estate_backend.model.Project;
import com.devcamp.api.real_estate_backend.model.RealEstate;
import com.devcamp.api.real_estate_backend.repository.MasterLayoutRepository;
import com.devcamp.api.real_estate_backend.repository.ProjectRepository;
import com.devcamp.api.real_estate_backend.repository.RealEstateRepository;

// Nghiệp vụ dự án.
@Service
public class ProjectService {

    public static final String STATUS_PENDING = "PENDING";
    public static final String STATUS_APPROVED = "APPROVED";
    public static final String STATUS_REJECTED = "REJECTED";

    private static final int LOOKUP_LIMIT = 200;

    private static final String NOTICE_APPROVED = "PROJECT_APPROVED";
    private static final String NOTICE_REJECTED = "PROJECT_REJECTED";

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private RealEstateRepository realEstateRepository;

    @Autowired
    private MasterLayoutRepository masterLayoutRepository;

    @Autowired
    private NotificationService notificationService;

    /**
     * Danh sách dự án công khai: chỉ trả về dự án đã được duyệt.
     */
    public Page<Project> getProjects(int page, int size) {
        validatePagination(page, size);

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by("id").descending());

        return projectRepository.findByApprovalStatus(
                STATUS_APPROVED,
                pageable);
    }

    /**
     * Xem chi tiết dự án.
     * Dự án chưa duyệt chỉ chủ sở hữu hoặc Admin mới xem được.
     */
    public Project getProjectById(Integer id) {
        if (id == null || id < 0) {
            throw new IllegalArgumentException(
                    "ID dự án phải lớn hơn 0");
        }

        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy dự án có ID: " + id));

        if (!STATUS_APPROVED.equals(project.getApprovalStatus())) {
            Integer employeeId = getCurrentEmployeeIdOrNull();

            boolean allowed = isAdmin()
                    || (employeeId != null
                    && employeeId.equals(project.getCreatedBy()));

            if (!allowed) {
                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy dự án có ID: " + id);
            }
        }

        return project;
    }

    /**
     * Tìm kiếm dự án công khai: chỉ trả về dự án đã được duyệt.
     */
    public Page<Project> searchProjects(
            String keyword,
            Integer provinceId,
            Integer districtId,
            int page,
            int size) {

        validatePagination(page, size);
        validateLocationIds(provinceId, districtId);

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by("id").descending());

        return projectRepository.searchProjects(
                normalizeKeyword(keyword),
                provinceId,
                districtId,
                STATUS_APPROVED,
                pageable);
    }

    /**
     * Danh sách dự án do chính người dùng hiện tại tạo.
     */
    public Page<Project> getMyProjects(
            String keyword,
            String status,
            int page,
            int size) {

        validatePagination(page, size);
        validateStatus(status);

        Integer employeeId = getCurrentEmployeeId();

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by("id").descending());

        return projectRepository.searchMyProjects(
                employeeId,
                normalizeKeyword(keyword),
                normalizeStatus(status),
                pageable);
    }

    /**
     * Danh sách gọn các dự án đã duyệt để chọn khi đăng tin.
     */
    public List<ProjectLookupResponse> getProjectLookup(
            Integer provinceId,
            Integer districtId) {

        validateLocationIds(provinceId, districtId);

        Pageable limit = PageRequest.of(0, LOOKUP_LIMIT);

        return projectRepository
                .findApprovedForLookup(provinceId, districtId, limit)
                .stream()
                .map(ProjectLookupResponse::new)
                .toList();
    }

    /**
     * Danh sách dự án dành cho Admin: thấy tất cả trạng thái.
     */
    public Page<Project> getAdminProjects(
            String keyword,
            String status,
            int page,
            int size) {

        validatePagination(page, size);
        validateStatus(status);

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by("id").descending());

        return projectRepository.searchAllProjects(
                normalizeKeyword(keyword),
                normalizeStatus(status),
                pageable);
    }

    /**
     * Danh sách tin đăng đã duyệt thuộc một dự án.
     */
    public Page<RealEstate> getProjectRealEstates(
            Integer id,
            int page,
            int size) {

        validatePagination(page, size);

        // Dùng chung quy tắc xem dự án: dự án chưa duyệt chỉ chủ/Admin xem được.
        Project project = getProjectById(id);

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by("id").descending());

        return realEstateRepository
                .findByProject_IdAndApprovalStatusAndIsDeletedFalse(
                        project.getId(),
                        STATUS_APPROVED,
                        pageable);
    }

    // Tạo dự án bất động sản mới.
    @Transactional
    public Project createProject(Project project) {
        validateProject(project);

        Integer employeeId = getCurrentEmployeeId();

        // ID được tự động sinh bởi MySQL.
        project.setId(null);

        // Không tin createdBy/trạng thái do client gửi lên.
        project.setCreatedBy(employeeId);
        project.setApprovalStatus(
                isAdmin() ? STATUS_APPROVED : STATUS_PENDING);
        project.setApprovalNote(null);
        project.setUpdatedAt(LocalDateTime.now());

        Project saved = projectRepository.save(project);

        // Dự án của HomeSeller cần duyệt: báo cho ADMIN biết.
        if (STATUS_PENDING.equals(saved.getApprovalStatus())) {
            notificationService.createPendingProjectNotification(
                    saved.getId(),
                    displayName(saved),
                    saved.getCreatedBy());
        }

        return saved;
    }

    // Cập nhật thông tin dự án.
    @Transactional
    public Project updateProject(Integer id, Project project) {
        if (id == null || id < 0) {
            throw new IllegalArgumentException(
                    "ID dự án phải lớn hơn 0");
        }

        Project existing = projectRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy dự án có ID: " + id));

        ensureCanManage(existing);

        validateProject(project);

        // Giữ ID và chủ sở hữu của bản ghi gốc.
        project.setId(id);
        project.setCreatedBy(existing.getCreatedBy());

        // HomeSeller sửa dự án phải chờ duyệt lại.
        // Admin sửa thì giữ trạng thái đã duyệt.
        project.setApprovalStatus(
                isAdmin() ? STATUS_APPROVED : STATUS_PENDING);
        project.setApprovalNote(null);
        project.setUpdatedAt(LocalDateTime.now());

        return projectRepository.save(project);
    }

    // Xóa dự án bất động sản.
    @Transactional
    public Map<String, String> deleteProject(Integer id) {
        if (id == null || id < 0) {
            throw new IllegalArgumentException(
                    "ID dự án không được âm");
        }

        Project existing = projectRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy dự án có ID: " + id));

        ensureCanManage(existing);

        // Không cho xóa nếu vẫn còn tin bất động sản liên kết.
        if (realEstateRepository.existsByProject_Id(id)) {
            throw new IllegalStateException(
                    "Không thể xóa dự án vì vẫn còn tin bất động sản "
                            + "đang liên kết. Vui lòng chuyển hoặc xóa các tin "
                            + "liên quan trước.");
        }

        // Không cho xóa nếu vẫn còn mặt bằng thuộc dự án.
        if (masterLayoutRepository.existsByProjectId(id)) {
            throw new IllegalStateException(
                    "Không thể xóa dự án vì vẫn còn mặt bằng điển hình "
                            + "đang liên kết. Vui lòng xử lý các mặt bằng trước.");
        }

        projectRepository.deleteById(id);

        Map<String, String> response = new HashMap<>();
        response.put("message", "Xóa dự án thành công");
        response.put("id", id.toString());

        return response;
    }

    // Duyệt dự án đang chờ.
    @Transactional
    public Project approveProject(Integer id) {
        Project project = findProjectOrThrow(id);

        project.setApprovalStatus(STATUS_APPROVED);
        project.setApprovalNote(null);
        project.setUpdatedAt(LocalDateTime.now());

        Project saved = projectRepository.save(project);

        notificationService.createProjectNotification(
                saved.getCreatedBy(),
                NOTICE_APPROVED,
                "Dự án đã được duyệt",
                "Dự án \"" + displayName(saved) + "\" đã được duyệt.",
                saved.getId());

        return saved;
    }

    // Từ chối dự án kèm lý do.
    @Transactional
    public Project rejectProject(Integer id, String reason) {
        if (reason == null || reason.isBlank()) {
            throw new IllegalArgumentException(
                    "Vui lòng nhập lý do từ chối dự án");
        }

        Project project = findProjectOrThrow(id);

        project.setApprovalStatus(STATUS_REJECTED);
        project.setApprovalNote(reason.trim());
        project.setUpdatedAt(LocalDateTime.now());

        Project saved = projectRepository.save(project);

        notificationService.createProjectNotification(
                saved.getCreatedBy(),
                NOTICE_REJECTED,
                "Dự án bị từ chối",
                "Dự án \"" + displayName(saved)
                        + "\" bị từ chối. Lý do: " + reason.trim(),
                saved.getId());

        return saved;
    }

    private String displayName(Project project) {
        return project.getName() == null || project.getName().isBlank()
                ? "Dự án #" + project.getId()
                : project.getName();
    }

    private Project findProjectOrThrow(Integer id) {
        if (id == null || id < 0) {
            throw new IllegalArgumentException(
                    "ID dự án phải lớn hơn 0");
        }

        return projectRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy dự án có ID: " + id));
    }

    /**
     * Chỉ chủ sở hữu hoặc Admin được sửa/xóa dự án.
     */
    private void ensureCanManage(Project project) {
        if (isAdmin()) {
            return;
        }

        Integer employeeId = getCurrentEmployeeId();

        if (project.getCreatedBy() == null
                || !employeeId.equals(project.getCreatedBy())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Bạn không có quyền thay đổi dự án này");
        }
    }

    private void validateProject(Project project) {
        if (project == null) {
            throw new IllegalArgumentException(
                    "Dữ liệu dự án không được để trống");
        }

        if (project.getName() == null || project.getName().isBlank()) {
            throw new IllegalArgumentException(
                    "Tên dự án không được để trống");
        }

        if (project.getProvinceId() == null) {
            throw new IllegalArgumentException(
                    "Vui lòng chọn tỉnh/thành phố của dự án");
        }

        if (project.getNumApartment() == null
                || project.getNumApartment() < 0) {
            throw new IllegalArgumentException(
                    "Số căn hộ không được để trống hoặc âm");
        }

        if (project.getInvestor() == null) {
            throw new IllegalArgumentException(
                    "Chủ đầu tư không được để trống");
        }

        if (project.getUtilities() == null
                || project.getUtilities().isBlank()) {
            throw new IllegalArgumentException(
                    "Tiện ích không được để trống");
        }

        if (project.getRegionLink() == null
                || project.getRegionLink().isBlank()) {
            throw new IllegalArgumentException(
                    "Vị trí liên kết vùng không được để trống");
        }
    }

    private void validatePagination(int page, int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new IllegalArgumentException(
                    "page phải >= 0, size phải từ 1 đến 100");
        }
    }

    private void validateLocationIds(
            Integer provinceId,
            Integer districtId) {

        if (provinceId != null && provinceId < 1) {
            throw new IllegalArgumentException(
                    "provinceId phải lớn hơn 0");
        }

        if (districtId != null && districtId < 1) {
            throw new IllegalArgumentException(
                    "districtId phải lớn hơn 0");
        }
    }

    private void validateStatus(String status) {
        if (status == null || status.isBlank()) {
            return;
        }

        String normalized = status.trim().toUpperCase();

        if (!STATUS_PENDING.equals(normalized)
                && !STATUS_APPROVED.equals(normalized)
                && !STATUS_REJECTED.equals(normalized)) {
            throw new IllegalArgumentException(
                    "Trạng thái dự án không hợp lệ");
        }
    }

    private String normalizeStatus(String status) {
        return status == null || status.isBlank()
                ? null
                : status.trim().toUpperCase();
    }

    private String normalizeKeyword(String keyword) {
        return keyword == null || keyword.isBlank()
                ? null
                : keyword.trim();
    }

    private Integer getCurrentEmployeeId() {
        Integer employeeId = getCurrentEmployeeIdOrNull();

        if (employeeId == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Vui lòng đăng nhập");
        }

        return employeeId;
    }

    private Integer getCurrentEmployeeIdOrNull() {
        Authentication authentication = SecurityContextHolder
                .getContext()
                .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || !(authentication.getPrincipal() instanceof Integer)) {
            return null;
        }

        return (Integer) authentication.getPrincipal();
    }

    private boolean isAdmin() {
        Authentication authentication = SecurityContextHolder
                .getContext()
                .getAuthentication();

        return authentication != null
                && authentication.getAuthorities().stream()
                        .map(authority -> authority.getAuthority())
                        .anyMatch("ROLE_ADMIN"::equals);
    }
}
