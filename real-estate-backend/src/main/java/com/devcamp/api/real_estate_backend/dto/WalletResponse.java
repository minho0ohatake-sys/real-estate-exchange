
package com.devcamp.api.real_estate_backend.dto;

import java.time.LocalDateTime;

/**
 * Thông tin ví tiền trả về cho người dùng.
 */
public class WalletResponse {

    private Integer employeeId;
    private Long balance;
    private LocalDateTime updatedAt;

    public WalletResponse() {
    }

    public WalletResponse(
            Integer employeeId,
            Long balance,
            LocalDateTime updatedAt) {

        this.employeeId = employeeId;
        this.balance = balance;
        this.updatedAt = updatedAt;
    }

    public Integer getEmployeeId() {
        return employeeId;
    }

    public void setEmployeeId(Integer employeeId) {
        this.employeeId = employeeId;
    }

    public Long getBalance() {
        return balance;
    }

    public void setBalance(Long balance) {
        this.balance = balance;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
