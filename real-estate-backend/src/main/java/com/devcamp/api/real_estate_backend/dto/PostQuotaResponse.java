package com.devcamp.api.real_estate_backend.dto;

import java.time.LocalDateTime;

/**
 * Quota đăng tin trong ngày của tài khoản hiện tại.
 */
public class PostQuotaResponse {

    private Integer limit;
    private int used;
    private Integer remaining;
    private boolean unlimited;
    private LocalDateTime vipExpiresAt;
    private String message;

    public PostQuotaResponse(
            Integer limit,
            int used,
            Integer remaining,
            boolean unlimited,
            LocalDateTime vipExpiresAt,
            String message) {

        this.limit = limit;
        this.used = used;
        this.remaining = remaining;
        this.unlimited = unlimited;
        this.vipExpiresAt = vipExpiresAt;
        this.message = message;
    }

    public Integer getLimit() {
        return limit;
    }

    public int getUsed() {
        return used;
    }

    public Integer getRemaining() {
        return remaining;
    }

    public boolean isUnlimited() {
        return unlimited;
    }

    public LocalDateTime getVipExpiresAt() {
        return vipExpiresAt;
    }

    public String getMessage() {
        return message;
    }
}
