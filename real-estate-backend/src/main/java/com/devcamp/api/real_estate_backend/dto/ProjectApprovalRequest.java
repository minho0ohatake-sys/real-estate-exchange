package com.devcamp.api.real_estate_backend.dto;

/**
 * Lý do từ chối dự án do Admin gửi lên.
 */
public class ProjectApprovalRequest {

    private String reason;

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }
}
