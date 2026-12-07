
package com.devcamp.api.real_estate_backend.dto;

/**
 * Kết quả xử lý callback VNPay.
 */
public class VnPayCallbackResult {

    private final boolean success;
    private final String orderCode;
    private final String status;
    private final String message;
    private final String rspCode;
    private final String rspMessage;

    public VnPayCallbackResult(
            boolean success,
            String orderCode,
            String status,
            String message,
            String rspCode,
            String rspMessage) {

        this.success = success;
        this.orderCode = orderCode;
        this.status = status;
        this.message = message;
        this.rspCode = rspCode;
        this.rspMessage = rspMessage;
    }

    public boolean isSuccess() {
        return success;
    }

    public String getOrderCode() {
        return orderCode;
    }

    public String getStatus() {
        return status;
    }

    public String getMessage() {
        return message;
    }

    public String getRspCode() {
        return rspCode;
    }

    public String getRspMessage() {
        return rspMessage;
    }
}
