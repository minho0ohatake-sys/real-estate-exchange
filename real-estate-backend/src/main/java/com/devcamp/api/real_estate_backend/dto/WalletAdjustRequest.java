
package com.devcamp.api.real_estate_backend.dto;

/**
 * Yêu cầu Admin cộng/trừ số dư ví.
 */
public class WalletAdjustRequest {

    private Long amount;
    private String reason;

    public Long getAmount() {
        return amount;
    }

    public void setAmount(Long amount) {
        this.amount = amount;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }
}
