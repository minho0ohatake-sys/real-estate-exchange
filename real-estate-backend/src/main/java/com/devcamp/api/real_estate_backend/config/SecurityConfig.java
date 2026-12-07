//cấu hình bảo mật và phân quyền truy cập API trong Spring Boot
package com.devcamp.api.real_estate_backend.config;

import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;

import jakarta.servlet.DispatcherType;

// Cấu hình bảo mật, CORS, JWT và phân quyền API.
@Configuration
public class SecurityConfig {

        @Autowired
        private JwtAuthenticationFilter jwtAuthenticationFilter;

        // Danh sách origin được phép gọi API, phân tách bằng dấu phẩy.
        // Ví dụ production: https://real-estate-exchange.vercel.app
        @Value("${app.cors.allowed-origins:http://localhost:5173,http://localhost:5174}")
        private String allowedOrigins;

        @Bean
        // chuỗi các bộ lọc bảo mật được Spring Security sử dụng để xử lý HTTP Request
        public SecurityFilterChain securityFilterChain(
                        HttpSecurity http) throws Exception {

                http
                                .cors(cors -> cors.configurationSource(request -> {
                                        CorsConfiguration config = new CorsConfiguration();
                                        config.setAllowedOriginPatterns(
                                                        Arrays.stream(allowedOrigins.split(","))
                                                                        .map(String::trim)
                                                                        .filter(origin -> !origin.isBlank())
                                                                        .toList());
                                        config.setAllowedMethods(
                                                        List.of("GET", "POST", "PUT", "DELETE",
                                                                        "PATCH", "OPTIONS"));
                                        config.setAllowedHeaders(List.of("*"));
                                        config.setAllowCredentials(true);
                                        return config;
                                }))
                                .csrf(csrf -> csrf.disable())
                                .sessionManagement(session -> session.sessionCreationPolicy(
                                                SessionCreationPolicy.STATELESS))
                                .exceptionHandling(exception -> exception
                                                .authenticationEntryPoint((request, response, ex) -> response.sendError(
                                                                401, "Vui lòng đăng nhập bằng JWT"))
                                                .accessDeniedHandler((request, response, ex) -> response.sendError(
                                                                403, "Bạn không có quyền thực hiện thao tác này")))

                                .authorizeHttpRequests(auth -> auth
                                                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                                                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                                                // Cho phép đăng nhập và đăng ký mà không cần JWT
                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/auth/login",
                                                                "/api/auth/register")
                                                .permitAll()
                                                // Form Liên hệ công khai, không cần đăng nhập.
                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/contact")
                                                .permitAll()
                                                // Cho phép USER và ADMIN tải ảnh lên hệ thống bằng JWT
                                                .requestMatchers(HttpMethod.POST, "/api/uploads/**")
                                                .hasAnyRole("CUSTOMER", "HOME_SELLER", "ADMIN")
                                                // Mua gói VIP bằng số dư ví.
                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/vip/packages/*/purchase")
                                                .hasAnyRole("CUSTOMER", "HOME_SELLER", "ADMIN")

                                                // Chỉ ADMIN được quản lý tài khoản nhân viên
                                                .requestMatchers("/api/employees", "/api/employees/**").hasRole("ADMIN")
                                                // Chỉ ADMIN được quản lý và duyệt tin bất động sản
                                                .requestMatchers("/api/admin/real-estates/**")
                                                .hasAnyRole("HOME_SELLER", "ADMIN")
                                                
                                                // Chỉ ADMIN được xem và xử lý tin nhắn liên hệ.
                                                .requestMatchers("/api/admin/contact-messages/**")
                                                .hasRole("ADMIN")
                                                // Chỉ ADMIN được quản lý gói VIP, ví và giao dịch.
                                                .requestMatchers(
                                                                "/api/admin/vip-packages/**",
                                                                "/api/admin/wallets/**",
                                                                "/api/admin/wallet-transactions/**",
                                                                "/api/admin/vip-subscriptions/**")
                                                .hasRole("ADMIN")

                                                // Chỉ ADMIN được xóa vĩnh viễn tin trong thùng rác
                                                .requestMatchers(
                                                                HttpMethod.DELETE,
                                                                "/api/real-estates/*/permanent")
                                                .hasRole("ADMIN")

                                                // USER và ADMIN được gửi yêu cầu ghi dữ liệu bất động sản.
                                                // Quyền sở hữu sẽ được kiểm tra trong RealEstateService.
                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/real-estates", "/api/real-estates/**")
                                                .hasAnyRole("CUSTOMER", "HOME_SELLER", "ADMIN")
                                                // USER và ADMIN được gửi yêu cầu cập nhật thông tin bất động sản.
                                                // Service sẽ kiểm tra người dùng có quyền sửa bài đăng hay không.
                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/real-estates", "/api/real-estates/**")
                                                .hasAnyRole("CUSTOMER", "HOME_SELLER", "ADMIN")
                                                // USER và ADMIN được phép gửi yêu cầu cập nhật từng phần.
                                                // Quyền thực hiện thao tác vẫn phải tuân theo quy tắc nghiệp vụ.
                                                .requestMatchers(
                                                                HttpMethod.PATCH,
                                                                "/api/real-estates", "/api/real-estates/**")
                                                .hasAnyRole("CUSTOMER", "HOME_SELLER", "ADMIN")
                                                // USER và ADMIN được phép gửi yêu cầu xóa bất động sản.
                                                // RealEstateService kiểm tra quyền sở hữu trước khi xóa.
                                                .requestMatchers(
                                                                HttpMethod.DELETE,
                                                                "/api/real-estates", "/api/real-estates/**")
                                                .hasAnyRole("CUSTOMER", "HOME_SELLER", "ADMIN")
                                                // Chỉ USER và ADMIN đã đăng nhập mới được xem bài đăng của tài khoản
                                                // hiện tại.
                                                // Service lấy employeeId từ JWT để xác định người đăng và chỉ trả về
                                                // tin chưa bị xóa mềm.
                                                .requestMatchers(HttpMethod.GET, "/api/real-estates/my")
                                                .hasAnyRole("CUSTOMER", "HOME_SELLER", "ADMIN")
                                                // Quota đăng tin và trạng thái VIP của chính mình.
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/real-estates/post-quota",
                                                                "/api/vip/my")
                                                .hasAnyRole("CUSTOMER", "HOME_SELLER", "ADMIN")
                                                // Chỉ USER và ADMIN đã đăng nhập mới được xem thùng rác.
                                                // Service sẽ kiểm tra quyền sở hữu: USER chỉ xem tin của mình,
                                                // ADMIN có thể xem tất cả tin đã xóa mềm.
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/real-estates/trash")
                                                .hasAnyRole("CUSTOMER", "HOME_SELLER", "ADMIN")
                                                // Chuông thông báo dành cho người dùng và ADMIN.
                                                // PATCH cũng phải khai báo riêng vì mặc định
                                                // các thao tác ghi chỉ dành cho ADMIN.
                                                .requestMatchers("/api/notifications/**")
                                                .hasAnyRole("CUSTOMER", "HOME_SELLER", "ADMIN")
                                                // Người dùng được lưu ghi chú quan tâm.
                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/interests/**")
                                                .hasAnyRole("CUSTOMER", "HOME_SELLER", "ADMIN")
                                                // Hồ sơ cá nhân: mọi tài khoản đã đăng nhập đều được xem/sửa hồ sơ của
                                                // mình.
                                                .requestMatchers("/api/profile", "/api/profile/**")
                                                .hasAnyRole("CUSTOMER", "HOME_SELLER", "ADMIN")
                                                // Callback VNPay: cổng thanh toán gọi không có JWT.
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/wallet/vnpay/return",
                                                                "/api/wallet/vnpay/ipn")
                                                .permitAll()
                                                // Ví tiền: chỉ chủ ví được xem/nạp tiền.
                                                .requestMatchers("/api/wallet", "/api/wallet/**")
                                                .hasAnyRole("CUSTOMER", "HOME_SELLER", "ADMIN")
                                                // Khách hàng chỉ ADMIN/HOME_SELLER được xem danh sách khách hàng.
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/customers",
                                                                "/api/customers/**")
                                                .hasAnyRole("HOME_SELLER", "ADMIN")
                                                // Quản lý dự án dành cho Admin (xem tất cả, duyệt, từ chối).
                                                .requestMatchers("/api/admin/projects/**")
                                                .hasRole("ADMIN")
                                                // Danh sách dự án của chính HomeSeller.
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/projects/my")
                                                .hasAnyRole("HOME_SELLER", "ADMIN")
                                                // HomeSeller được tạo/sửa/xóa dự án của mình.
                                                // Quyền sở hữu được kiểm tra trong ProjectService.
                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/projects", "/api/projects/**")
                                                .hasAnyRole("HOME_SELLER", "ADMIN")
                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/projects", "/api/projects/**")
                                                .hasAnyRole("HOME_SELLER", "ADMIN")
                                                .requestMatchers(
                                                                HttpMethod.DELETE,
                                                                "/api/projects", "/api/projects/**")
                                                .hasAnyRole("HOME_SELLER", "ADMIN")
                                                // Các API GET vẫn công khai
                                                .requestMatchers(HttpMethod.GET, "/api/**").permitAll()

                                                // Các thao tác ghi dữ liệu của module khác chỉ dành cho ADMIN
                                                .requestMatchers(HttpMethod.POST, "/api/**").hasRole("ADMIN")
                                                .requestMatchers(HttpMethod.PUT, "/api/**").hasRole("ADMIN")
                                                .requestMatchers(HttpMethod.PATCH, "/api/**").hasRole("ADMIN")
                                                .requestMatchers(HttpMethod.DELETE, "/api/**").hasRole("ADMIN")
                                                // Cho phép mọi người xem ảnh đã tải lên
                                                .requestMatchers(HttpMethod.GET, "/uploads/**").permitAll()
                                                .anyRequest().denyAll())

                                .addFilterBefore(
                                                jwtAuthenticationFilter,
                                                UsernamePasswordAuthenticationFilter.class);

                return http.build();
        }

        @Bean
        // Interface dùng để mã hóa và kiểm tra mật khẩu
        public PasswordEncoder passwordEncoder() {
                // BCrypt là thuật toán băm mật khẩu một chiều, giúp lưu mật khẩu an toàn hơn
                // trong database
                return new BCryptPasswordEncoder();
        }
}
