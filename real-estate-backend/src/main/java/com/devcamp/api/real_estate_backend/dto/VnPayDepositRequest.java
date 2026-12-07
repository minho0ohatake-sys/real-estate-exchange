
package com.devcamp.api.real_estate_backend.dto;

/**
 * Yêu cầu tạo đơn nạp tiền qua VNPay.
 */
public class VnPayDepositRequest {

    private Long amount;
    private String bankCode;

    public Long getAmount() {
        return amount;
    }

    public void setAmount(Long amount) {
        this.amount = amount;
    }

    public String getBankCode() {
        return bankCode;
    }

    public void setBankCode(String bankCode) {
        this.bankCode = bankCode;
    }
}
