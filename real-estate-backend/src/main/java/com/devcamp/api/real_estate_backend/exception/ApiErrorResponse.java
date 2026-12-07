package com.devcamp.api.real_estate_backend.exception;

import java.time.LocalDateTime;
import java.util.Map;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Cấu trúc JSON lỗi thống nhất cho toàn bộ API.
 *
 * Ví dụ:
 * {
 * "timestamp": "2026-11-01T10:00:00",
 * "status": 409,
 * "error": "Conflict",
 * "message": "Không thể xóa vì dữ liệu đang được tham chiếu",
 * "path": "/api/customers/5",
 * "fieldErrors": null
 * }
 * ytuong la
 * Lỗi xảy ra lúc nào?
 * Lỗi thuộc loại gì?
 * HTTP status là bao nhiêu?
 * Thông báo lỗi là gì?
 * API nào bị lỗi?
 */
// Chỉ đưa những thuộc tính có giá trị khác null vào JSON khi Backend trả kết
// quả
@JsonInclude(JsonInclude.Include.NON_NULL)
// dùng để đóng gói thông tin lỗi trước khi trả về cho Frontend
public class ApiErrorResponse {

    private final LocalDateTime timestamp;
    private final int status;
    private final String error;
    private final String message;
    private final String path;
    private final Map<String, String> fieldErrors;

    public ApiErrorResponse(
            LocalDateTime timestamp,
            int status,
            String error,
            String message,
            String path,
            // Lưu lỗi của các trường như email, password
            Map<String, String> fieldErrors) {
        this.timestamp = timestamp;
        this.status = status;
        this.error = error;
        this.message = message;
        this.path = path;
        this.fieldErrors = fieldErrors;
    }

    public LocalDateTime getTimestamp() {
        return timestamp;
    }

    public int getStatus() {
        return status;
    }

    public String getError() {
        return error;
    }

    public String getMessage() {
        return message;
    }

    public String getPath() {
        return path;
    }

    public Map<String, String> getFieldErrors() {
        return fieldErrors;
    }
}
