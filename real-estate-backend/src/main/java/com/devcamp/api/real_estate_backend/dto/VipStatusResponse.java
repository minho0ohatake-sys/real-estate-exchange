
package com.devcamp.api.real_estate_backend.dto;

import java.time.LocalDateTime;

/**
 * Trạng thái VIP hiện tại của tài khoản.
 */
public class VipStatusResponse {

    private boolean active;
    private Integer packageId;
    private String packageName;
    private LocalDateTime startAt;
    private LocalDateTime endAt;
    private Long remainingDays;
    private String message;

    public VipStatusResponse(
            boolean active,
            Integer packageId,
            String packageName,
            LocalDateTime startAt,
            LocalDateTime endAt,
            Long remainingDays,
            String message) {

        this.active = active;
        this.packageId = packageId;
        this.packageName = packageName;
        this.startAt = startAt;
        this.endAt = endAt;
        this.remainingDays = remainingDays;
        this.message = message;
    }

    public boolean isActive() {
        return active;
    }

    public Integer getPackageId() {
        return packageId;
    }

    public String getPackageName() {
        return packageName;
    }

    public LocalDateTime getStartAt() {
        return startAt;
    }

    public LocalDateTime getEndAt() {
        return endAt;
    }

    public Long getRemainingDays() {
        return remainingDays;
    }

    public String getMessage() {
        return message;
    }
}
