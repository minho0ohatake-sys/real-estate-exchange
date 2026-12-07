
package com.devcamp.api.real_estate_backend.service;

import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import com.devcamp.api.real_estate_backend.dto.ChangePasswordRequest;
import com.devcamp.api.real_estate_backend.dto.ProfileResponse;
import com.devcamp.api.real_estate_backend.dto.ProfileUpdateRequest;
import com.devcamp.api.real_estate_backend.model.Employee;
import com.devcamp.api.real_estate_backend.repository.EmployeeRepository;

// Nghiệp vụ hồ sơ.
@Service
public class ProfileService {

    private static final Pattern EMAIL_PATTERN = Pattern.compile(
            "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    @Autowired
    private EmployeeRepository employeeRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    public ProfileResponse getCurrentProfile() {
        Employee employee = getCurrentEmployee();
        return toResponse(employee);
    }

    // Cập nhật hồ sơ của tài khoản hiện tại.
    public ProfileResponse updateProfile(ProfileUpdateRequest request) {
        validateProfile(request);

        Employee employee = getCurrentEmployee();

        String email = trimOrNull(request.getEmail());

        if (email != null && !email.equalsIgnoreCase(
                employee.getEmail() == null ? "" : employee.getEmail())) {
            if (employeeRepository.existsByEmail(email)) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Email đã được sử dụng bởi tài khoản khác");
            }
        }

        employee.setFirstName(request.getFirstName().trim());
        employee.setLastName(request.getLastName().trim());
        employee.setEmail(email == null ? null : email.toLowerCase());
        employee.setHomePhone(trimOrNull(request.getHomePhone()));
        employee.setAddress(trimOrNull(request.getAddress()));
        employee.setCity(trimOrNull(request.getCity()));
        employee.setRegion(trimOrNull(request.getRegion()));
        employee.setPostalCode(trimOrNull(request.getPostalCode()));
        employee.setCountry(trimOrNull(request.getCountry()));
        employee.setPhoto(trimOrNull(request.getPhoto()));
        employee.setNotes(trimOrNull(request.getNotes()));

        return toResponse(employeeRepository.save(employee));
    }

    // Đổi mật khẩu của tài khoản hiện tại.
    public void changePassword(ChangePasswordRequest request) {
        if (request == null
                || !StringUtils.hasText(request.getCurrentPassword())
                || !StringUtils.hasText(request.getNewPassword())) {
            throw new IllegalArgumentException(
                    "Vui lòng nhập mật khẩu hiện tại và mật khẩu mới");
        }

        String currentPassword = request.getCurrentPassword();
        String newPassword = request.getNewPassword();

        if (newPassword.length() < 8) {
            throw new IllegalArgumentException(
                    "Mật khẩu mới phải có ít nhất 8 ký tự");
        }

        if (currentPassword.equals(newPassword)) {
            throw new IllegalArgumentException(
                    "Mật khẩu mới phải khác mật khẩu hiện tại");
        }

        Employee employee = getCurrentEmployee();
        String storedPassword = employee.getPassword();

        if (storedPassword == null || storedPassword.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Tài khoản chưa có mật khẩu");
        }

        boolean matches;

        if (storedPassword.startsWith("$2a$")
                || storedPassword.startsWith("$2b$")
                || storedPassword.startsWith("$2y$")) {
            matches = passwordEncoder.matches(
                    currentPassword, storedPassword);
        } else {
            matches = storedPassword.equals(currentPassword);
        }

        if (!matches) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Mật khẩu hiện tại không đúng");
        }

        employee.setPassword(passwordEncoder.encode(newPassword));
        employeeRepository.save(employee);
    }

    private Employee getCurrentEmployee() {
        Integer employeeId = getCurrentEmployeeId();

        return employeeRepository.findById(employeeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Không tìm thấy tài khoản đang đăng nhập"));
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

    private ProfileResponse toResponse(Employee employee) {
        ProfileResponse response = new ProfileResponse();
        response.setEmployeeID(employee.getEmployeeID());
        response.setUsername(employee.getUsername());
        response.setRole(resolveRole(employee.getUserLevel()));
        response.setFirstName(employee.getFirstName());
        response.setLastName(employee.getLastName());
        response.setEmail(employee.getEmail());
        response.setHomePhone(employee.getHomePhone());
        response.setAddress(employee.getAddress());
        response.setCity(employee.getCity());
        response.setRegion(employee.getRegion());
        response.setPostalCode(employee.getPostalCode());
        response.setCountry(employee.getCountry());
        response.setPhoto(employee.getPhoto());
        response.setNotes(employee.getNotes());
        response.setActivated(employee.getActivated());
        return response;
    }

    private String resolveRole(Integer userLevel) {
        if (Integer.valueOf(2).equals(userLevel)) {
            return "ADMIN";
        }

        if (Integer.valueOf(1).equals(userLevel)) {
            return "HOME_SELLER";
        }

        return "CUSTOMER";
    }

    private void validateProfile(ProfileUpdateRequest request) {
        if (request == null) {
            throw new IllegalArgumentException(
                    "Dữ liệu hồ sơ không được để trống");
        }

        if (!StringUtils.hasText(request.getFirstName())) {
            throw new IllegalArgumentException("Vui lòng nhập tên");
        }

        if (!StringUtils.hasText(request.getLastName())) {
            throw new IllegalArgumentException("Vui lòng nhập họ");
        }

        String firstName = request.getFirstName().trim();
        String lastName = request.getLastName().trim();

        if (firstName.length() > 10) {
            throw new IllegalArgumentException(
                    "Tên không được vượt quá 10 ký tự");
        }

        if (lastName.length() > 20) {
            throw new IllegalArgumentException(
                    "Họ không được vượt quá 20 ký tự");
        }

        if (StringUtils.hasText(request.getEmail())) {
            String email = request.getEmail().trim();

            if (email.length() > 255
                    || !EMAIL_PATTERN.matcher(email).matches()) {
                throw new IllegalArgumentException(
                        "Email không hợp lệ hoặc vượt quá 255 ký tự");
            }
        }

        checkLength("Số điện thoại", request.getHomePhone(), 24);
        checkLength("Địa chỉ", request.getAddress(), 60);
        checkLength("Thành phố", request.getCity(), 15);
        checkLength("Tỉnh/quận", request.getRegion(), 15);
        checkLength("Mã bưu chính", request.getPostalCode(), 10);
        checkLength("Quốc gia", request.getCountry(), 15);
        checkLength("Ảnh đại diện", request.getPhoto(), 500);
        checkLength("Giới thiệu", request.getNotes(), 5000);
    }

    private void checkLength(
            String field, String value, int maxLength) {
        if (value != null && value.trim().length() > maxLength) {
            throw new IllegalArgumentException(
                    field + " không được vượt quá "
                            + maxLength + " ký tự");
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
