
package com.devcamp.api.real_estate_backend.service;

import java.nio.charset.StandardCharsets;
import java.util.Date;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

// Nghiệp vụ JWT.
@Service
public class JwtService {
    // Đây là biến lưu khóa bí mật dùng để ký và xác minh JWT
    @Value("${app.jwt.secret}")
    private String jwtSecret;
    // xác định thời gian tồn tại của JWT Token
    @Value("${app.jwt.expiration-ms:3600000}")
    private long jwtExpirationMs;

    // phương thức tạo khóa bí mật để ký và xác minh JWT
    private SecretKey getSigningKey() {
        // Chuyển chuỗi thành mảng byte theo chuẩn UTF-8
        byte[] keyBytes = jwtSecret.getBytes(StandardCharsets.UTF_8);
        // thuật toán HMAC-SHA256 yêu cầu khóa có tối thiểu 256 bit để đáp ứng độ dài
        // khóa cần thiết
        if (keyBytes.length < 32) {
            throw new IllegalStateException(
                    "JWT secret phải có ít nhất 32 byte");
        }

        return Keys.hmacShaKeyFor(keyBytes);
    }

    // Tạo JWT Token
    public String generateToken(
            Integer employeeId,
            String username,
            String role) {
        // Lấy thời gian hiện tại
        Date now = new Date();
        Date expiration = new Date(
                now.getTime() + jwtExpirationMs);
        // phương thức của thư viện JJWT dùng để xây dựng một JWT Token
        return Jwts.builder()
                .subject(username)
                .claim("employeeId", employeeId)
                .claim("role", role)
                // issuedAt() thiết lập thời điểm token được phát hành
                .issuedAt(now)
                .expiration(expiration)
                // khóa bí mật được tạo từ phương thức getSigningKey() để ký token
                .signWith(getSigningKey())
                .compact();
    }

    // Giải mã và lấy thông tin JWT
    public Claims extractClaims(String token) {
        return Jwts.parser()
                // Cung cấp khóa bí mật để xác minh chữ ký của token
                .verifyWith(getSigningKey())
                // Xây dựng đối tượng Parser với cấu hình đã thiết lập
                .build()
                // Phân tích JWT và kiểm tra chữ ký
                .parseSignedClaims(token)
                .getPayload();
    }

    // Kiểm tra JWT có hợp lệ không
    public boolean isTokenValid(String token) {
        // Nếu token có chữ ký sai, sai định dạng hoặc hết hạn, phương thức có thể phát
        // sinh ngoại lệ
        try {
            Claims claims = extractClaims(token);

            return claims.getSubject() != null
                    && claims.getExpiration() != null
                    && claims.getExpiration().after(new Date());
            // Nếu xảy ra lỗi khi xử lý token, chương trình bắt ngoại lệ và trả về false
        } catch (io.jsonwebtoken.JwtException
                | IllegalArgumentException ex) {
            return false;
        }
    }
}
