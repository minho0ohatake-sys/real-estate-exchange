
package com.devcamp.api.real_estate_backend.dto;

import java.time.LocalDateTime;

/**
 * Kết quả mua/gia hạn gói VIP.
 */
public class VipPurchaseResponse {

    private Integer subscriptionId;
    private Integer packageId;
    private String packageName;
    private LocalDateTime startAt;
    private LocalDateTime endAt;
    private Long walletBalance;
    private Integer transactionId;
    private String message;

    public VipPurchaseResponse(
            Integer subscriptionId,
            Integer packageId,
            String packageName,
            LocalDateTime startAt,
            LocalDateTime endAt,
            Long walletBalance,
            Integer transactionId,
            String message) {

        this.subscriptionId = subscriptionId;
        this.packageId = packageId;
        this.packageName = packageName;
        this.startAt = startAt;
        this.endAt = endAt;
        this.walletBalance = walletBalance;
        this.transactionId = transactionId;
        this.message = message;
    }

    public Integer getSubscriptionId() {
        return subscriptionId;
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

    public Long getWalletBalance() {
        return walletBalance;
    }

    public Integer getTransactionId() {
        return transactionId;
    }

    public String getMessage() {
        return message;
    }
}
