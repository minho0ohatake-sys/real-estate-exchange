
package com.devcamp.api.real_estate_backend.dto;

import java.time.LocalDateTime;

import com.devcamp.api.real_estate_backend.model.PaymentOrder;

/**
 * Thông tin đơn nạp tiền trả về cho người dùng.
 */
public class DepositOrderResponse {

    private Integer id;
    private String orderCode;
    private Long amount;
    private String provider;
    private String status;
    private LocalDateTime createdAt;
    private String message;

    public DepositOrderResponse(PaymentOrder order, String message) {
        this.id = order.getId();
        this.orderCode = order.getOrderCode();
        this.amount = order.getAmount();
        this.provider = order.getProvider();
        this.status = order.getStatus();
        this.createdAt = order.getCreatedAt();
        this.message = message;
    }

    public Integer getId() {
        return id;
    }

    public String getOrderCode() {
        return orderCode;
    }

    public Long getAmount() {
        return amount;
    }

    public String getProvider() {
        return provider;
    }

    public String getStatus() {
        return status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public String getMessage() {
        return message;
    }
}
