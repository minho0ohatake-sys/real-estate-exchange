
package com.devcamp.api.real_estate_backend.dto;

import java.time.LocalDateTime;

import com.devcamp.api.real_estate_backend.model.PaymentOrder;

/**
 * Thông tin đơn nạp tiền VNPay trả về cho frontend.
 */
public class VnPayDepositResponse {

    private String orderCode;
    private Long amount;
    private String status;
    private String payUrl;
    private LocalDateTime createdAt;
    private String message;

    public VnPayDepositResponse(
            PaymentOrder order,
            String payUrl,
            String message) {

        this.orderCode = order.getOrderCode();
        this.amount = order.getAmount();
        this.status = order.getStatus();
        this.payUrl = payUrl;
        this.createdAt = order.getCreatedAt();
        this.message = message;
    }

    public String getOrderCode() {
        return orderCode;
    }

    public Long getAmount() {
        return amount;
    }

    public String getStatus() {
        return status;
    }

    public String getPayUrl() {
        return payUrl;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public String getMessage() {
        return message;
    }
}
