
package com.devcamp.api.real_estate_backend.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import com.devcamp.api.real_estate_backend.model.Employee;
import com.devcamp.api.real_estate_backend.repository.EmployeeRepository;

// Nghiệp vụ nhân viên.
@Service
public class EmployeeService {

    @Autowired
    private EmployeeRepository employeeRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private WalletService walletService;

    public Page<Employee> getEmployees(int page, int size) {
        validatePagination(page, size);

        Pageable pageable = PageRequest.of(page, size, Sort.by("employeeID").descending());
        return employeeRepository.findAll(pageable);
    }

    public Employee getEmployeeById(Integer id) {
        return employeeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy nhân viên với ID: " + id));
    }

    // Tìm kiếm nhân viên.
    public Page<Employee> searchEmployees(
            String keyword, int page, int size) {

        validatePagination(page, size);

        if (!StringUtils.hasText(keyword)) {
            throw new IllegalArgumentException(
                    "Từ khóa tìm kiếm không được để trống");
        }

        Pageable pageable = PageRequest.of(page, size, Sort.by("employeeID").descending());

        return employeeRepository.searchEmployees(
                keyword.trim(), pageable);
    }

    // Tạo nhân viên.
    @Transactional
    public Employee createEmployee(Employee employee) {
        validateEmployee(employee);

        employee.setEmployeeID(null);

        if (employee.getUserLevel() == null) {
            employee.setUserLevel(0);
        }

        // Mã hóa mật khẩu trước khi lưu để không lưu plaintext vào database.
        employee.setPassword(
                encodePasswordIfNeeded(employee.getPassword()));

        Employee saved = employeeRepository.save(employee);
        walletService.ensureWallet(saved.getEmployeeID());

        return saved;
    }

    // Cập nhật nhân viên.
    public Employee updateEmployee(Integer id, Employee employee) {
        validateEmployee(employee);

        Employee existing = getEmployeeById(id);

        existing.setLastName(employee.getLastName().trim());
        existing.setFirstName(employee.getFirstName().trim());
        existing.setTitle(employee.getTitle());
        existing.setTitleOfCourtesy(employee.getTitleOfCourtesy());
        existing.setBirthDate(employee.getBirthDate());
        existing.setHireDate(employee.getHireDate());
        existing.setAddress(employee.getAddress());
        existing.setCity(employee.getCity());
        existing.setRegion(employee.getRegion());
        existing.setPostalCode(employee.getPostalCode());
        existing.setCountry(employee.getCountry());
        existing.setHomePhone(employee.getHomePhone());
        existing.setExtension(employee.getExtension());
        existing.setPhoto(employee.getPhoto());
        existing.setNotes(employee.getNotes());
        existing.setReportsTo(employee.getReportsTo());
        existing.setUsername(employee.getUsername());
        existing.setEmail(employee.getEmail());
        existing.setActivated(employee.getActivated());
        existing.setProfile(employee.getProfile());
        existing.setUserLevel(employee.getUserLevel());

        // Chỉ cập nhật mật khẩu nếu client gửi mật khẩu mới.
        if (StringUtils.hasText(employee.getPassword())) {
            existing.setPassword(
                    encodePasswordIfNeeded(employee.getPassword()));
        }

        return employeeRepository.save(existing);
    }

    public void deleteEmployee(Integer id) {
        Employee employee = getEmployeeById(id);
        employeeRepository.delete(employee);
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

    private void validateEmployee(Employee employee) {
        if (employee == null) {
            throw new IllegalArgumentException(
                    "Dữ liệu nhân viên không được để trống");
        }

        if (!StringUtils.hasText(employee.getLastName())) {
            throw new IllegalArgumentException(
                    "LastName không được để trống");
        }

        if (!StringUtils.hasText(employee.getFirstName())) {
            throw new IllegalArgumentException(
                    "FirstName không được để trống");
        }

        checkLength("LastName", employee.getLastName(), 20);
        checkLength("FirstName", employee.getFirstName(), 10);
        checkLength("Title", employee.getTitle(), 30);
        checkLength("TitleOfCourtesy", employee.getTitleOfCourtesy(), 25);
        checkLength("Address", employee.getAddress(), 60);
        checkLength("City", employee.getCity(), 15);
        checkLength("Region", employee.getRegion(), 15);
        checkLength("PostalCode", employee.getPostalCode(), 10);
        checkLength("Country", employee.getCountry(), 15);
        checkLength("HomePhone", employee.getHomePhone(), 24);
        checkLength("Extension", employee.getExtension(), 4);
        checkLength("Photo", employee.getPhoto(), 50);
        checkLength("Username", employee.getUsername(), 50);
        checkLength("Password", employee.getPassword(), 255);
        checkLength("Email", employee.getEmail(), 255);

        if (employee.getActivated() != null
                && !employee.getActivated().equals("Y")
                && !employee.getActivated().equals("N")) {
            throw new IllegalArgumentException(
                    "Activated chỉ được nhận giá trị Y hoặc N");
        }
    }

    private void checkLength(
            String field, String value, int maxLength) {

        if (value != null && value.length() > maxLength) {
            throw new IllegalArgumentException(
                    field + " không được vượt quá "
                            + maxLength + " ký tự");
        }
    }

    /**
     * Băm mật khẩu nếu đang là plaintext.
     *
     * Nếu client đã gửi chuỗi BCrypt (bắt đầu bằng $2a$, $2b$ hoặc $2y$)
     * thì giữ nguyên để tránh băm hai lần.
     */
    private String encodePasswordIfNeeded(String password) {
        if (!StringUtils.hasText(password)) {
            return password;
        }

        if (password.startsWith("$2a$")
                || password.startsWith("$2b$")
                || password.startsWith("$2y$")) {
            return password;
        }

        return passwordEncoder.encode(password);
    }

}
