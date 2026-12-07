
package com.devcamp.api.real_estate_backend.dto;

/**
 * Yêu cầu tạo đơn nạp tiền demo.
 */
public class CreateDepositRequest {

    private Long amount;

    public Long getAmount() {
        return amount;
    }

    public void setAmount(Long amount) {
        this.amount = amount;
    }
}
