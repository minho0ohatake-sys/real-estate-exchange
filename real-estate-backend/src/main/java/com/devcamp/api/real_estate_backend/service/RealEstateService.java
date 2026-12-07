
package com.devcamp.api.real_estate_backend.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.devcamp.api.real_estate_backend.dto.RealEstateContactResponse;
import com.devcamp.api.real_estate_backend.model.Employee;
import com.devcamp.api.real_estate_backend.model.Project;
import com.devcamp.api.real_estate_backend.model.RealEstate;
import com.devcamp.api.real_estate_backend.repository.EmployeeRepository;
import com.devcamp.api.real_estate_backend.repository.ProjectRepository;
import com.devcamp.api.real_estate_backend.repository.RealEstateRepository;

// Nghiệp vụ bất động sản.
@Service
public class RealEstateService {

        @Autowired
        private RealEstateRepository realEstateRepository;
        @Autowired
        private EmployeeRepository employeeRepository;
        @Autowired
        private NotificationService notificationService;
        @Autowired
        private EmployeeScopeService employeeScopeService;
        @Autowired
        private PostQuotaService postQuotaService;
        @Autowired
        private ProjectRepository projectRepository;

        private static final String STATUS_PENDING = "PENDING";
        private static final String STATUS_APPROVED = "APPROVED";
        private static final String STATUS_REJECTED = "REJECTED";

        public List<RealEstate> getAllRealEstates() {
                return realEstateRepository.findAll();
        }

        // Lấy danh sách bài đăng của tài khoản đang đăng nhập
        public Page<RealEstate> getMyRealEstates(Pageable pageable) {
                Integer employeeId = getCurrentEmployeeId();

                return realEstateRepository.findByCreateByAndIsDeletedFalse(
                                employeeId, pageable);
        }

        public Page<RealEstate> getRealEstates(Pageable pageable) {
                return realEstateRepository
                                .findByApprovalStatusAndIsDeletedFalse(
                                                "APPROVED",
                                                pageable);
        }

        // Tin mới nhất đã duyệt, dùng cho trang chủ.
        public List<RealEstate> getLatestRealEstates(int limit) {
                return realEstateRepository
                                .findByApprovalStatusAndIsDeletedFalse(
                                                "APPROVED",
                                                PageRequest.of(
                                                                0,
                                                                limit,
                                                                Sort.by("id").descending()))
                                .getContent();
        }

        /**
         * Lấy danh sách tin đang chờ duyệt trong phạm vi của người dùng.
         * ADMIN xem tất cả, HOME_SELLER xem tin thuộc phạm vi quản lý.
         */
        public Page<RealEstate> getPendingRealEstates(Pageable pageable) {
                requireStaff();

                boolean allCreators = isAdmin();
                List<Integer> creatorIds = allCreators
                                ? List.of(-1)
                                : getSellerScopeIds();

                return realEstateRepository.findPendingForStaff(
                                allCreators,
                                creatorIds,
                                pageable);
        }

        /**
         * Danh sách tin dành cho trang quản lý của ADMIN/HOME_SELLER.
         */
        public Page<RealEstate> getStaffRealEstates(
                        String keyword,
                        String status,
                        Integer provinceId,
                        Integer type,
                        Integer request,
                        int page,
                        int size,
                        String sortDirection) {

                requireStaff();

                if (page < 0 || size < 1 || size > 100) {
                        throw new IllegalArgumentException(
                                        "page phải >= 0, size phải từ 1 đến 100");
                }

                String normalizedStatus = null;

                if (status != null && !status.isBlank()) {
                        normalizedStatus = status.trim().toUpperCase();

                        if (!List.of(STATUS_PENDING,
                                        STATUS_APPROVED,
                                        STATUS_REJECTED)
                                        .contains(normalizedStatus)) {
                                throw new IllegalArgumentException(
                                                "Trạng thái duyệt không hợp lệ");
                        }
                }

                String normalizedSort = sortDirection == null
                                ? "desc"
                                : sortDirection.trim().toLowerCase();

                if (!List.of("asc", "desc").contains(normalizedSort)) {
                        throw new IllegalArgumentException(
                                        "sortDirection chỉ nhận giá trị asc hoặc desc");
                }

                boolean allCreators = isAdmin();
                List<Integer> creatorIds = allCreators
                                ? List.of(-1)
                                : getSellerScopeIds();

                Sort.Direction direction = "asc".equals(normalizedSort)
                                ? Sort.Direction.ASC
                                : Sort.Direction.DESC;

                Pageable pageable = PageRequest.of(
                                page,
                                size,
                                Sort.by(direction, "id"));

                return realEstateRepository.searchStaffRealEstates(
                                keyword == null || keyword.isBlank()
                                                ? null
                                                : keyword.trim(),
                                normalizedStatus,
                                provinceId,
                                type,
                                request,
                                allCreators,
                                creatorIds,
                                pageable);
        }

        /**
         * Admin duyệt tin bất động sản.
         */
        @Transactional
        public RealEstate approveRealEstate(Integer id) {
                requireStaff();

                RealEstate property = getPendingRealEstateOrThrow(id);
                requireApprovalPermission(property);
                property.setApprovalStatus(STATUS_APPROVED);
                property.setApprovalNote(null);
                property.setUpdateBy(getCurrentEmployeeId());

                RealEstate saved = realEstateRepository.save(property);

                notificationService.createUserNotification(
                                property.getCreateBy(),
                                "REAL_ESTATE_APPROVED",
                                "Tin đăng đã được duyệt",
                                "Tin \"" + getPropertyTitle(property)
                                                + "\" của bạn đã được duyệt và hiển thị công khai.",
                                property.getId());

                return saved;
        }

        /**
         * Admin từ chối tin bất động sản kèm lý do.
         */
        @Transactional
        public RealEstate rejectRealEstate(Integer id, String reason) {
                requireStaff();

                if (reason == null || reason.isBlank()) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Vui lòng nhập lý do từ chối");
                }

                if (reason.trim().length() > 1000) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Lý do từ chối không được vượt quá 1000 ký tự");
                }

                RealEstate property = getPendingRealEstateOrThrow(id);
                requireApprovalPermission(property);
                property.setApprovalStatus(STATUS_REJECTED);
                property.setApprovalNote(reason.trim());
                property.setUpdateBy(getCurrentEmployeeId());

                RealEstate saved = realEstateRepository.save(property);

                notificationService.createUserNotification(
                                property.getCreateBy(),
                                "REAL_ESTATE_REJECTED",
                                "Tin đăng bị từ chối",
                                "Tin \"" + getPropertyTitle(property)
                                                + "\" của bạn đã bị từ chối. Lý do: "
                                                + reason.trim(),
                                property.getId());

                return saved;
        }

        private String getPropertyTitle(RealEstate property) {
                if (property.getTitle() == null
                                || property.getTitle().isBlank()) {
                        return "Bất động sản #" + property.getId();
                }

                return property.getTitle();
        }

        /**
         * Chỉ cho phép duyệt hoặc từ chối tin đang PENDING và chưa bị xóa mềm.
         */
        private RealEstate getPendingRealEstateOrThrow(Integer id) {
                if (id == null || id < 1) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "ID bất động sản không hợp lệ");
                }

                RealEstate property = realEstateRepository
                                .findByIdAndApprovalStatusAndIsDeletedFalse(
                                                id,
                                                STATUS_PENDING)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Không tìm thấy tin đang chờ duyệt"));

                return property;
        }

        /**
         * ADMIN duyệt mọi tin. HOME_SELLER chỉ duyệt tin của khách hàng.
         */
        private void requireApprovalPermission(RealEstate property) {
                if (isAdmin()) {
                        return;
                }

                if (!employeeScopeService.isCustomer(
                                property.getCreateBy())) {
                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "HomeSeller chỉ được duyệt tin của khách hàng");
                }
        }

        // Kiểm tra tài khoản hiện tại là ADMIN hoặc HOME_SELLER.
        private void requireStaff() {
                if (!isAdmin() && !isHomeSeller()) {
                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "Chỉ Admin hoặc HomeSeller mới có quyền thực hiện thao tác này");
                }
        }

        // Lấy danh sách khách hàng thuộc phạm vi HomeSeller.
        private List<Integer> getSellerScopeIds() {
                return employeeScopeService.getSellerScopeIds(
                                getCurrentEmployeeId());
        }

        /**
         * Kiểm tra quyền ADMIN trong Service.
         */
        private void requireAdmin() {
                if (!isAdmin()) {
                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "Chỉ Admin mới có quyền thực hiện thao tác này");
                }
        }

        // Tìm kiếm bất động sản theo nhiều tiêu chí.
        public Page<RealEstate> searchRealEstates(
                        String keyword,
                        Long minPrice,
                        Long maxPrice,
                        Integer type,
                        Integer request,
                        Integer provinceId,
                        BigDecimal minAcreage,
                        BigDecimal maxAcreage,
                        int page,
                        int size) {

                if (page < 0 || size < 1 || size > 100) {
                        throw new IllegalArgumentException(
                                        "page phải >= 0, size phải từ 1 đến 100");
                }

                if (minPrice != null && maxPrice != null
                                && minPrice > maxPrice) {
                        throw new IllegalArgumentException(
                                        "Giá thấp nhất không được lớn hơn giá cao nhất");
                }

                if (minAcreage != null && maxAcreage != null
                                && minAcreage.compareTo(maxAcreage) > 0) {
                        throw new IllegalArgumentException(
                                        "Diện tích tối thiểu không được lớn hơn diện tích tối đa");
                }

                return realEstateRepository.searchRealEstates(
                                keyword == null || keyword.isBlank()
                                                ? null
                                                : keyword.trim(),
                                minPrice,
                                maxPrice,
                                type,
                                request,
                                provinceId,
                                minAcreage,
                                maxAcreage,
                                PageRequest.of(page, size, Sort.by("id").descending()));
        }

        public RealEstate getRealEstateById(Integer id) {
                if (id == null || id < 1) {
                        throw new IllegalArgumentException(
                                        "ID bất động sản phải lớn hơn 0");
                }

                return realEstateRepository.findById(id)
                                .orElseThrow(() -> new RuntimeException(
                                                "Không tìm thấy bất động sản có ID: " + id));
        }

        // Tạo tin đăng bất động sản mới.
        @Transactional
        public RealEstate createRealEstate(RealEstate realEstate) {
                validateRealEstate(realEstate);

                // CUSTOMER bị giới hạn 2 bài/ngày; VIP/nhân viên không giới hạn.
                postQuotaService.consumePostOrThrow();

                Integer employeeId = getCurrentEmployeeId();

                // Backend tự sinh ID.
                realEstate.setId(null);

                // Không tin createBy do frontend gửi lên.
                realEstate.setCreateBy(employeeId);

                // Ghi nhận người cập nhật gần nhất.
                realEstate.setUpdateBy(employeeId);

                // ADMIN/HOME_SELLER đăng tin được công khai ngay.
                // CUSTOMER đăng tin phải chờ duyệt.
                if (isAdmin() || isHomeSeller()) {
                        realEstate.setApprovalStatus(STATUS_APPROVED);
                } else {
                        realEstate.setApprovalStatus(STATUS_PENDING);
                }

                realEstate.setApprovalNote(null);

                // Tin mới chưa bị xóa.
                realEstate.setIsDeleted(false);
                realEstate.setDeletedAt(null);

                if (realEstate.getDateCreate() == null) {
                        realEstate.setDateCreate(LocalDateTime.now());
                }

                applyProject(realEstate, null);

                RealEstate saved = realEstateRepository.save(realEstate);

                // Đọc lại để nạp sẵn project (tránh lỗi lazy khi trả JSON).
                return realEstateRepository
                                .findByIdAndIsDeletedFalse(saved.getId())
                                .orElse(saved);
        }

        // Cập nhật tin đăng bất động sản.
        public RealEstate updateRealEstate(
                        Integer id,
                        RealEstate realEstate) {

                if (id == null || id < 1) {
                        throw new IllegalArgumentException(
                                        "ID bất động sản phải lớn hơn 0");
                }

                Integer employeeId = getCurrentEmployeeId();

                RealEstate existing = realEstateRepository
                                .findByIdAndIsDeletedFalse(id)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Không tìm thấy bất động sản hoặc tin đã bị xóa"));

                // ADMIN sửa mọi tin.
                // HOME_SELLER sửa tin của khách hàng và tin của chính mình.
                // CUSTOMER chỉ sửa tin do chính mình tạo.
                boolean canEdit;

                if (isAdmin()) {
                        canEdit = true;
                } else if (isHomeSeller()) {
                        canEdit = employeeId.equals(existing.getCreateBy())
                                        || employeeScopeService.isCustomer(
                                                        existing.getCreateBy());
                } else {
                        canEdit = employeeId.equals(existing.getCreateBy());
                }

                if (!canEdit) {
                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "Bạn không có quyền sửa tin bất động sản này");
                }

                validateRealEstate(realEstate);

                // ID và người tạo luôn lấy từ bản ghi gốc.
                realEstate.setId(id);
                realEstate.setCreateBy(existing.getCreateBy());
                realEstate.setUpdateBy(employeeId);

                // Trạng thái duyệt do Backend quản lý.
                if (isAdmin() || isHomeSeller()) {
                        // Nhân viên sửa tin thì coi như đã kiểm duyệt.
                        realEstate.setApprovalStatus(STATUS_APPROVED);
                        realEstate.setApprovalNote(null);
                } else {
                        // Khách hàng sửa tin, kể cả tin đã duyệt, phải chờ duyệt lại.
                        realEstate.setApprovalStatus(STATUS_PENDING);
                        realEstate.setApprovalNote(null);
                }

                // Giữ nguyên trạng thái xóa của bản ghi hiện tại.
                realEstate.setIsDeleted(existing.getIsDeleted());
                realEstate.setDeletedAt(existing.getDeletedAt());

                if (realEstate.getDateCreate() == null) {
                        realEstate.setDateCreate(existing.getDateCreate());
                }

                applyProject(realEstate, existing);

                RealEstate saved = realEstateRepository.save(realEstate);

                // Đọc lại để nạp sẵn project (tránh lỗi lazy khi trả JSON).
                return realEstateRepository
                                .findByIdAndIsDeletedFalse(saved.getId())
                                .orElse(saved);
        }

        // Xóa mềm bất động sản.
        public RealEstate softDeleteRealEstate(Integer id) {
                if (id == null || id < 1) {
                        throw new IllegalArgumentException(
                                        "ID bất động sản phải lớn hơn 0");
                }

                Integer employeeId = getCurrentEmployeeId();

                RealEstate existing = realEstateRepository.findByIdAndIsDeletedFalse(id)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Không tìm thấy bất động sản hoặc tin đã bị xóa"));

                // ADMIN xóa mọi tin.
                // HOME_SELLER và CUSTOMER chỉ xóa tin của chính mình.
                if (!isAdmin()
                                && !employeeId.equals(existing.getCreateBy())) {
                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "Bạn không có quyền xóa tin bất động sản này");
                }

                existing.setIsDeleted(true);
                existing.setDeletedAt(LocalDateTime.now());
                existing.setUpdateBy(employeeId);

                return realEstateRepository.save(existing);
        }

        // ADMIN xem tất cả tin đã xóa.
        // HOME_SELLER xem tin đã xóa trong phạm vi quản lý.
        // CUSTOMER chỉ xem tin của mình.
        public Page<RealEstate> getDeletedRealEstates(Pageable pageable) {
                if (isAdmin()) {
                        return realEstateRepository.findByIsDeletedTrue(pageable);
                }

                if (isHomeSeller()) {
                        return realEstateRepository
                                        .findByCreateByInAndIsDeletedTrue(
                                                        getSellerScopeIds(),
                                                        pageable);
                }

                Integer employeeId = getCurrentEmployeeId();

                return realEstateRepository.findByCreateByAndIsDeletedTrue(
                                employeeId,
                                pageable);
        }

        // Xóa tin đăng bất động sản.
        public void deleteRealEstate(Integer id) {
                if (id == null || id < 1) {
                        throw new IllegalArgumentException(
                                        "ID bất động sản phải lớn hơn 0");
                }

                Integer employeeId = getCurrentEmployeeId();

                RealEstate existing = realEstateRepository.findById(id)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Không tìm thấy bất động sản có ID: " + id));

                // USER chỉ được xóa tin do chính mình tạo.
                if (!isAdmin()
                                && !employeeId.equals(existing.getCreateBy())) {
                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "Bạn không có quyền xóa tin bất động sản này");
                }

                realEstateRepository.delete(existing);
        }

        // Khôi phục tin đã xóa mềm.
        public RealEstate restoreRealEstate(Integer id) {
                if (id == null || id < 1) {
                        throw new IllegalArgumentException(
                                        "ID bất động sản phải lớn hơn 0");
                }

                Integer employeeId = getCurrentEmployeeId();

                RealEstate existing = realEstateRepository
                                .findByIdAndIsDeletedTrue(id)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Không tìm thấy tin trong thùng rác"));

                // ADMIN khôi phục mọi tin.
                // HOME_SELLER khôi phục tin trong phạm vi quản lý.
                // CUSTOMER chỉ khôi phục tin của mình.
                if (isAdmin()) {
                        // Cho phép.
                } else if (isHomeSeller()) {
                        if (!getSellerScopeIds().contains(
                                        existing.getCreateBy())) {
                                throw new ResponseStatusException(
                                                HttpStatus.FORBIDDEN,
                                                "Bạn không có quyền khôi phục tin này");
                        }
                } else if (!employeeId.equals(existing.getCreateBy())) {
                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "Bạn không có quyền khôi phục tin này");
                }

                existing.setIsDeleted(false);
                existing.setDeletedAt(null);
                existing.setUpdateBy(employeeId);

                return realEstateRepository.save(existing);
        }

        // Xóa cứng: chỉ ADMIN được phép thực hiện.
        public void hardDeleteRealEstate(Integer id) {
                requireAdmin();

                if (id == null || id < 1) {
                        throw new IllegalArgumentException(
                                        "ID bất động sản phải lớn hơn 0");
                }

                RealEstate existing = realEstateRepository
                                .findByIdAndIsDeletedTrue(id)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Không tìm thấy tin trong thùng rác"));

                realEstateRepository.delete(existing);
        }

        // lấy mã nhân viên từ JWT đã xác thực
        private Integer getCurrentEmployeeId() {
                Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

                System.out.println(
                                "[SERVICE DEBUG] Authentication: " + authentication);

                if (authentication == null
                                || !authentication.isAuthenticated()
                                || !(authentication.getPrincipal() instanceof Integer)) {
                        throw new ResponseStatusException(
                                        HttpStatus.UNAUTHORIZED,
                                        "Vui lòng đăng nhập");
                }

                return (Integer) authentication.getPrincipal();
        }

        // xác định người dùng có quyền ADMIN hay không
        private boolean isAdmin() {
                Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

                return authentication != null
                                && authentication.getAuthorities().stream()
                                                .map(GrantedAuthority::getAuthority)
                                                .anyMatch("ROLE_ADMIN"::equals);
        }

        private boolean isHomeSeller() {
                Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

                return authentication != null
                                && authentication.getAuthorities().stream()
                                                .map(GrantedAuthority::getAuthority)
                                                .anyMatch("ROLE_HOME_SELLER"::equals);
        }

        /**
         * Gắn dự án vào tin đăng.
         *
         * - Chỉ HOME_SELLER và ADMIN được chọn dự án.
         * - CUSTOMER sửa tin thì giữ nguyên dự án hiện có (nếu có).
         * - Dự án phải tồn tại, đã được duyệt và cùng tỉnh/thành với tin.
         */
        private void applyProject(RealEstate target, RealEstate existing) {
                Project requested = target.getProject();
                Integer requestedId = requested == null
                                ? null
                                : requested.getId();

                boolean canChooseProject = isHomeSeller() || isAdmin();

                if (!canChooseProject) {
                        if (requestedId != null) {
                                throw new ResponseStatusException(
                                                HttpStatus.FORBIDDEN,
                                                "Chỉ HomeSeller được chọn dự án cho tin đăng");
                        }

                        // Khách hàng sửa tin: không được làm mất dự án hiện có.
                        target.setProject(
                                        existing == null ? null : existing.getProject());
                        return;
                }

                if (requestedId == null) {
                        target.setProject(null);
                        return;
                }

                Project project = projectRepository.findById(requestedId)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.BAD_REQUEST,
                                                "Dự án không tồn tại"));

                if (!"APPROVED".equals(project.getApprovalStatus())) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Dự án chưa được duyệt nên không thể chọn");
                }

                if (target.getProvinceId() != null
                                && project.getProvinceId() != null
                                && !target.getProvinceId()
                                                .equals(project.getProvinceId())) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Dự án không thuộc tỉnh/thành đã chọn");
                }

                // Luôn dùng entity do JPA quản lý, tránh client gửi object giả.
                target.setProject(project);
        }

        private void validateRealEstate(RealEstate realEstate) {
                if (realEstate == null) {
                        throw new IllegalArgumentException(
                                        "Dữ liệu bất động sản không được để trống");
                }

                if (realEstate.getAddress() == null
                                || realEstate.getAddress().isBlank()) {
                        throw new IllegalArgumentException(
                                        "Địa chỉ bất động sản không được để trống");
                }

                if (realEstate.getPrice() != null
                                && realEstate.getPrice() < 0) {
                        throw new IllegalArgumentException(
                                        "Giá bất động sản không được âm");
                }

                if (realEstate.getAcreage() != null
                                && realEstate.getAcreage().signum() < 0) {
                        throw new IllegalArgumentException(
                                        "Diện tích bất động sản không được âm");
                }
        }

        // Lấy thông tin liên hệ của người tạo tin đăng.
        public RealEstateContactResponse getRealEstateContact(Integer id) {

                // Tìm tin bất động sản.
                RealEstate property = getRealEstateById(id);

                // createBy là EmployeeID của người tạo tin.
                Integer employeeId = property.getCreateBy();

                if (employeeId == null) {
                        throw new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Tin đăng chưa có thông tin người tạo");
                }

                // Tìm nhân viên tương ứng.
                Employee employee = employeeRepository.findById(employeeId)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Không tìm thấy tài khoản người đăng"));

                // Không trả về thông tin liên hệ nếu chưa có email.
                if (employee.getEmail() == null || employee.getEmail().isBlank()) {
                        throw new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Người đăng chưa cung cấp email liên hệ");
                }

                String fullName = ((employee.getLastName() == null ? "" : employee.getLastName())
                                + " "
                                + (employee.getFirstName() == null ? "" : employee.getFirstName())).trim();

                return new RealEstateContactResponse(
                                property.getId(),
                                property.getTitle(),
                                fullName,
                                employee.getEmail());
        }

}
