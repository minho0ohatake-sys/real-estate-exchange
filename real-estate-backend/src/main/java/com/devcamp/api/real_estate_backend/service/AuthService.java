package com.devcamp.api.real_estate_backend.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.devcamp.api.real_estate_backend.dto.LoginRequest;
import com.devcamp.api.real_estate_backend.dto.LoginResponse;
import com.devcamp.api.real_estate_backend.dto.RegisterRequest;
import com.devcamp.api.real_estate_backend.model.Employee;
import com.devcamp.api.real_estate_backend.repository.EmployeeRepository;

// Nghiệp vụ xác thực.
@Service
public class AuthService {

        @Autowired
        private EmployeeRepository employeeRepository;

        @Autowired
        private PasswordEncoder passwordEncoder;

        @Autowired
        private JwtService jwtService;

        @Autowired
        private WalletService walletService;

        // Đăng nhập và trả về JWT.
        @Transactional
        public LoginResponse login(LoginRequest request) {
                if (request == null
                                || request.getUsername() == null
                                || request.getPassword() == null
                                || request.getUsername().isBlank()
                                || request.getPassword().isBlank()) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Username và password không được để trống");
                }

                Employee employee = employeeRepository
                                .findByUsername(request.getUsername().trim())
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.UNAUTHORIZED,
                                                "Username hoặc password không đúng"));

                if (!"Y".equalsIgnoreCase(employee.getActivated())) {
                        throw new ResponseStatusException(
                                        HttpStatus.UNAUTHORIZED,
                                        "Tài khoản chưa được kích hoạt");
                }

                String storedPassword = employee.getPassword();
                String rawPassword = request.getPassword();

                if (storedPassword == null || storedPassword.isBlank()) {
                        throw new ResponseStatusException(
                                        HttpStatus.UNAUTHORIZED,
                                        "Tài khoản chưa có mật khẩu");
                }

                boolean passwordMatches;

                if (storedPassword.startsWith("$2a$")
                                || storedPassword.startsWith("$2b$")
                                || storedPassword.startsWith("$2y$")) {
                        passwordMatches = passwordEncoder.matches(
                                        rawPassword, storedPassword);
                } else {
                        // Tương thích với mật khẩu cũ chưa mã hóa.
                        passwordMatches = storedPassword.equals(rawPassword);

                        // Chỉ mã hóa và lưu khi mật khẩu cũ chính xác.
                        if (passwordMatches) {
                                employee.setPassword(
                                                passwordEncoder.encode(rawPassword));
                                employeeRepository.save(employee);
                        }
                }

                if (!passwordMatches) {
                        throw new ResponseStatusException(
                                        HttpStatus.UNAUTHORIZED,
                                        "Username hoặc password không đúng");
                }

                String role = resolveRole(employee.getUserLevel());

                String token = jwtService.generateToken(
                                employee.getEmployeeID(),
                                employee.getUsername(),
                                role);

                return new LoginResponse(
                                employee.getEmployeeID(),
                                employee.getUsername(),
                                role,
                                "Đăng nhập thành công",
                                token);
        }

        /**
         * Quy ước vai trò theo UserLevel:
         * 2 = ADMIN, 1 = HOME_SELLER, còn lại = CUSTOMER.
         */
        private String resolveRole(Integer userLevel) {
                if (Integer.valueOf(2).equals(userLevel)) {
                        return "ADMIN";
                }

                if (Integer.valueOf(1).equals(userLevel)) {
                        return "HOME_SELLER";
                }

                return "CUSTOMER";
        }

        /**
         * Đăng ký tài khoản người dùng mới.
         */
        @Transactional
        public String register(RegisterRequest request) {
                if (request == null
                                || request.getFirstName() == null
                                || request.getLastName() == null
                                || request.getUsername() == null
                                || request.getEmail() == null
                                || request.getPassword() == null) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Vui lòng nhập đầy đủ thông tin đăng ký");
                }

                String firstName = request.getFirstName().trim();
                String lastName = request.getLastName().trim();
                String username = request.getUsername().trim();
                String email = request.getEmail().trim().toLowerCase();
                String password = request.getPassword();

                // Kiểm tra các trường bắt buộc.
                if (firstName.isBlank()
                                || lastName.isBlank()
                                || username.isBlank()
                                || email.isBlank()
                                || password.isBlank()) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Các trường đăng ký không được để trống");
                }

                // Kiểm tra độ dài theo cấu trúc bảng employees hiện tại.
                if (firstName.length() > 10) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Tên không được vượt quá 10 ký tự");
                }

                if (lastName.length() > 20) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Họ không được vượt quá 20 ký tự");
                }

                if (username.length() > 50) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Username không được vượt quá 50 ký tự");
                }

                if (email.length() > 255 || !email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Email không hợp lệ hoặc vượt quá 255 ký tự");
                }

                if (password.length() < 8) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Mật khẩu phải có ít nhất 8 ký tự");
                }
                // Kiểm tra tài khoản đã tồn tại.
                System.out.println(">>> REGISTER username = " + username);

                boolean usernameExists = employeeRepository.existsByUsername(username);

                System.out.println(">>> REGISTER usernameExists = " + usernameExists);

                if (usernameExists) {
                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "Username đã được sử dụng");
                }

                if (employeeRepository.existsByEmail(email)) {
                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "Email đã được sử dụng");
                }

                // Tạo tài khoản mới, không cấp quyền ADMIN.
                Employee employee = new Employee();
                employee.setFirstName(firstName);
                employee.setLastName(lastName);
                employee.setUsername(username);
                employee.setEmail(email);
                employee.setPassword(passwordEncoder.encode(password));
                employee.setActivated("Y");
                employee.setUserLevel(0);

                Employee saved = employeeRepository.save(employee);
                walletService.ensureWallet(saved.getEmployeeID());

                return "Đăng ký thành công. Bạn có thể đăng nhập.";
        }

}