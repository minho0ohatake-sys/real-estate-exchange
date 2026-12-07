
package com.devcamp.api.real_estate_backend.dto;

import java.time.LocalDateTime;

import com.devcamp.api.real_estate_backend.model.WalletTransaction;

/**
 * Một dòng lịch sử giao dịch ví.
 */
public class WalletTransactionResponse {

    private Integer id;
    private String type;
    private Long amount;
    private Long balanceBefore;
    private Long balanceAfter;
    private String status;
    private String referenceCode;
    private String description;
    private LocalDateTime createdAt;

    public WalletTransactionResponse(WalletTransaction transaction) {
        this.id = transaction.getId();
        this.type = transaction.getType();
        this.amount = transaction.getAmount();
        this.balanceBefore = transaction.getBalanceBefore();
        this.balanceAfter = transaction.getBalanceAfter();
        this.status = transaction.getStatus();
        this.referenceCode = transaction.getReferenceCode();
        this.description = transaction.getDescription();
        this.createdAt = transaction.getCreatedAt();
    }

    public Integer getId() {
        return id;
    }

    public String getType() {
        return type;
    }

    public Long getAmount() {
        return amount;
    }

    public Long getBalanceBefore() {
        return balanceBefore;
    }

    public Long getBalanceAfter() {
        return balanceAfter;
    }

    public String getStatus() {
        return status;
    }

    public String getReferenceCode() {
        return referenceCode;
    }

    public String getDescription() {
        return description;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
