
package com.devcamp.api.real_estate_backend.config;

import java.nio.file.Path;
import java.nio.file.Paths;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

// Cấu hình này.
//Spring sẽ đọc class này khi ứng dụng khởi động
@Configuration
// WebMvcConfigurer là interface cho phép chúng ta tùy chỉnh cách Spring MVC xử
// lý các request HTTP
public class FileUploadConfig implements WebMvcConfigurer {
    // Dùng để lấy giá trị cấu hình từ file application.properties
    @Value("${app.upload.dir:uploads}")
    // Biến lưu đường dẫn thư mục
    private String uploadDir;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        Path uploadPath = Paths.get(uploadDir)
                .toAbsolutePath()
                .normalize();
        // Chuyển đường dẫn thư mục thành URI để Spring Boot sử dụng
        String resourceLocation = uploadPath.toUri().toString();
        // Khai báo URL mà frontend sẽ sử dụng để truy cập hình ảnh
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(resourceLocation);
    }
}
