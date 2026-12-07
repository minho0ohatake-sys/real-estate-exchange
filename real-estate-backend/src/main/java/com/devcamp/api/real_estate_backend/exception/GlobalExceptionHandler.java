package com.devcamp.api.real_estate_backend.exception;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;

/**
 * Xử lý lỗi tập trung cho toàn bộ REST API.
 *
 * Mục tiêu:
 * - Trả về cùng một cấu trúc JSON cho mọi lỗi.
 * - Không để lộ chi tiết SQL/stack trace ra client.
 * - Chuyển lỗi ràng buộc database thành thông báo tiếng Việt dễ hiểu.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory
            .getLogger(GlobalExceptionHandler.class);

    /**
     * Lỗi chủ động ném ra từ service/controller với HTTP status cụ thể.
     */
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ApiErrorResponse> handleResponseStatusException(
            ResponseStatusException exception,
            HttpServletRequest request) {

        String message = exception.getReason() != null
                ? exception.getReason()
                : "Yêu cầu không hợp lệ.";

        return buildResponse(
                exception.getStatusCode(), message, request, null);
    }

    /**
     * Lỗi validate DTO bằng @Valid.
     * Trả về danh sách lỗi theo từng field để frontend hiển thị.
     */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> handleValidationException(
            MethodArgumentNotValidException exception,
            HttpServletRequest request) {

        Map<String, String> fieldErrors = new LinkedHashMap<>();

        for (FieldError fieldError : exception.getBindingResult()
                .getFieldErrors()) {
            fieldErrors.putIfAbsent(
                    fieldError.getField(),
                    fieldError.getDefaultMessage());
        }

        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.",
                request,
                fieldErrors);
    }

    /**
     * Lỗi validate trên tham số request (query param, path variable...).
     */
    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleConstraintViolation(
            ConstraintViolationException exception,
            HttpServletRequest request) {

        Map<String, String> fieldErrors = new LinkedHashMap<>();

        for (ConstraintViolation<?> violation : exception
                .getConstraintViolations()) {
            fieldErrors.putIfAbsent(
                    violation.getPropertyPath().toString(),
                    violation.getMessage());
        }

        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "Tham số không hợp lệ. Vui lòng kiểm tra lại.",
                request,
                fieldErrors);
    }

    /**
     * Lỗi dữ liệu đầu vào do service kiểm tra thủ công.
     */
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiErrorResponse> handleIllegalArgument(
            IllegalArgumentException exception,
            HttpServletRequest request) {

        return buildResponse(
                HttpStatus.BAD_REQUEST,
                exception.getMessage() != null
                        ? exception.getMessage()
                        : "Dữ liệu không hợp lệ.",
                request,
                null);
    }

    /**
     * Lỗi nghiệp vụ, ví dụ xóa dự án còn bất động sản liên kết.
     */
    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ApiErrorResponse> handleIllegalState(
            IllegalStateException exception,
            HttpServletRequest request) {

        return buildResponse(
                HttpStatus.CONFLICT,
                exception.getMessage() != null
                        ? exception.getMessage()
                        : "Không thể thực hiện thao tác do ràng buộc dữ liệu.",
                request,
                null);
    }

    /**
     * Body JSON sai định dạng hoặc thiếu dữ liệu bắt buộc.
     */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiErrorResponse> handleUnreadableMessage(
            HttpMessageNotReadableException exception,
            HttpServletRequest request) {

        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "Nội dung yêu cầu không hợp lệ hoặc sai định dạng JSON.",
                request,
                null);
    }

    /**
     * Tham số có kiểu dữ liệu không đúng, ví dụ id không phải số.
     */
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiErrorResponse> handleTypeMismatch(
            MethodArgumentTypeMismatchException exception,
            HttpServletRequest request) {

        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "Tham số '" + exception.getName() + "' không hợp lệ.",
                request,
                null);
    }

    /**
     * Lỗi ràng buộc database: trùng khóa, khóa ngoại, check constraint...
     * Không trả chi tiết SQL ra ngoài.
     */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleDataIntegrityViolation(
            DataIntegrityViolationException exception,
            HttpServletRequest request) {

        String detail = exception.getMostSpecificCause() != null
                ? exception.getMostSpecificCause().getMessage()
                : "";

        String normalized = detail == null
                ? ""
                : detail.toLowerCase(Locale.ROOT);

        HttpStatusCode status = HttpStatus.CONFLICT;
        String message;

        if (normalized.contains("duplicate entry")) {
            message = "Dữ liệu đã tồn tại. Vui lòng kiểm tra lại.";
        } else if (normalized.contains("foreign key constraint fails")) {
            message = "Không thể xóa hoặc cập nhật vì dữ liệu đang được "
                    + "tham chiếu ở bảng khác.";
        } else if (normalized.contains("check constraint")) {
            status = HttpStatus.BAD_REQUEST;
            message = "Dữ liệu không đúng ràng buộc của hệ thống.";
        } else if (normalized.contains("cannot be null")
                || normalized.contains("doesn't have a default value")) {
            status = HttpStatus.BAD_REQUEST;
            message = "Thiếu dữ liệu bắt buộc. Vui lòng kiểm tra lại.";
        } else {
            message = "Dữ liệu không hợp lệ hoặc đang được tham chiếu.";
        }

        return buildResponse(status, message, request, null);
    }

    /**
     * Người dùng đã đăng nhập nhưng không đủ quyền.
     */
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiErrorResponse> handleAccessDenied(
            AccessDeniedException exception,
            HttpServletRequest request) {

        return buildResponse(
                HttpStatus.FORBIDDEN,
                "Bạn không có quyền thực hiện thao tác này.",
                request,
                null);
    }

    /**
     * Không tìm thấy tài nguyên tĩnh hoặc route API.
     */
    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ApiErrorResponse> handleNoResourceFound(
            NoResourceFoundException exception,
            HttpServletRequest request) {

        return buildResponse(
                HttpStatus.NOT_FOUND,
                "Không tìm thấy tài nguyên yêu cầu.",
                request,
                null);
    }

    /**
     * Lỗi không xác định: ghi log đầy đủ ở server, chỉ trả thông báo chung.
     */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> handleUnhandledException(
            Exception exception,
            HttpServletRequest request) {

        log.error("Lỗi không xác định tại {}", request.getRequestURI(), exception);

        return buildResponse(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.",
                request,
                null);
    }

    /**
     * Tạo response lỗi thống nhất.
     */
    private ResponseEntity<ApiErrorResponse> buildResponse(
            HttpStatusCode statusCode,
            String message,
            HttpServletRequest request,
            Map<String, String> fieldErrors) {

        HttpStatus status = HttpStatus.resolve(statusCode.value());

        ApiErrorResponse body = new ApiErrorResponse(
                LocalDateTime.now(),
                statusCode.value(),
                status != null ? status.getReasonPhrase() : "Error",
                message,
                request.getRequestURI(),
                fieldErrors);

        return ResponseEntity.status(statusCode).body(body);
    }
}
