
package com.devcamp.api.real_estate_backend.dto;

/**
 * Thống kê nhanh cho trang Admin Ví/VIP.
 */
public class AdminWalletVipStatsResponse {

    private Long totalWalletBalance;
    private Long totalDeposits;
    private Long totalVipRevenue;
    private Long activeVipCount;
    private Long totalWallets;
    private Long totalPackages;

    public AdminWalletVipStatsResponse(
            Long totalWalletBalance,
            Long totalDeposits,
            Long totalVipRevenue,
            Long activeVipCount,
            Long totalWallets,
            Long totalPackages) {

        this.totalWalletBalance = totalWalletBalance;
        this.totalDeposits = totalDeposits;
        this.totalVipRevenue = totalVipRevenue;
        this.activeVipCount = activeVipCount;
        this.totalWallets = totalWallets;
        this.totalPackages = totalPackages;
    }

    public Long getTotalWalletBalance() {
        return totalWalletBalance;
    }

    public Long getTotalDeposits() {
        return totalDeposits;
    }

    public Long getTotalVipRevenue() {
        return totalVipRevenue;
    }

    public Long getActiveVipCount() {
        return activeVipCount;
    }

    public Long getTotalWallets() {
        return totalWallets;
    }

    public Long getTotalPackages() {
        return totalPackages;
    }
}
