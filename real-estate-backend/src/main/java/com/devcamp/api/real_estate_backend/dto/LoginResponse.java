
package com.devcamp.api.real_estate_backend.dto;

// DTO cho đăng nhập.
public class LoginResponse {

    private Integer employeeId;
    private String username;
    private String role;
    private String message;
    private String token;

    public LoginResponse(
            Integer employeeId,
            String username,
            String role,
            String message,
            String token) {
        this.employeeId = employeeId;
        this.username = username;
        this.role = role;
        this.message = message;
        this.token = token;
    }

    public Integer getEmployeeId() {
        return employeeId;
    }

    public String getUsername() {
        return username;
    }

    public String getRole() {
        return role;
    }

    public String getMessage() {
        return message;
    }

    public String getToken() {
        return token;
    }
}
