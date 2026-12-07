//bộ lọc xác thực người dùng bằng JWT (JSON Web Token)
package com.devcamp.api.real_estate_backend.config;

import java.io.IOException;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.devcamp.api.real_estate_backend.service.JwtService;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.util.List;

//thông báo cho Spring rằng đây là một Bean cần được quản lý trong Spring Container
@Component
// kiểm tra JWT trước khi request được chuyển đến Controller, tránh việc phải
// viết lại logic kiểm tra token ở từng API.
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    @Autowired
    private JwtService jwtService;

    @Override
    // Phương thức này xác định những URL nào không cần chạy qua bộ lọc JWT
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();

        return "/api/auth/login".equals(path)
                || "/api/auth/register".equals(path);
    }

    @Override
    // phương thức được thực thi khi request đi qua filter
    // Mỗi khi frontend gọi API không nằm trong danh sách bỏ qua, phương thức này sẽ
    // được thực thi
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            // FilterChain là chuỗi các bộ lọc, cho phép request đi qua các bộ lọc khác
            FilterChain filterChain)
            throws ServletException, IOException {
        //// Frontend gửi JWT Token lên backend thông qua HTTP Header có tên
        //// Authorization
        String authorizationHeader = request.getHeader("Authorization");

        if (authorizationHeader == null
                || !authorizationHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }
        // Tách JWT Token
        String token = authorizationHeader.substring(7);

        try {
            // Gọi phương thức isTokenValid()
            boolean valid = jwtService.isTokenValid(token);
            System.out.println("[JWT DEBUG] Token valid: " + valid);

            if (valid) {
                // Giải mã và lấy thông tin từ token
                Claims claims = jwtService.extractClaims(token);

                String username = claims.getSubject();
                String role = claims.get("role", String.class);
                Integer employeeId = claims.get("employeeId", Integer.class);

                System.out.println("[JWT DEBUG] Username: " + username);
                System.out.println("[JWT DEBUG] Role: " + role);
                System.out.println("[JWT DEBUG] Employee ID: " + employeeId);
                // Kiểm tra điều kiện xác thực
                if (username != null
                        && ("ADMIN".equals(role)
                        || "HOME_SELLER".equals(role)
                        || "CUSTOMER".equals(role))
                        && employeeId != null
                        && SecurityContextHolder.getContext().getAuthentication() == null) {
                    // tạo đối tượng Authentication để Spring Security biết người dùng hiện tại là
                    // ai và có quyền gì
                    UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                            employeeId,
                            null,
                            List.of(new SimpleGrantedAuthority("ROLE_" + role)));

                    SecurityContextHolder.getContext().setAuthentication(authentication);

                    System.out.println(
                            "[JWT DEBUG] Authentication after set: "
                                    + SecurityContextHolder.getContext().getAuthentication());
                }
            }

            // Xử lý lỗi khi token không hợp lệ
        } catch (JwtException | IllegalArgumentException ex) {
            System.out.println("[JWT DEBUG] Invalid token: " + ex.getClass().getSimpleName());
            // Xóa thông tin xác thực hiện tại khỏi SecurityContext
            SecurityContextHolder.clearContext();
        }

        filterChain.doFilter(request, response);
    }
}
