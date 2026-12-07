
package com.devcamp.api.real_estate_backend.dto;

import com.devcamp.api.real_estate_backend.model.VipPackage;

/**
 * Thông tin gói VIP trả về cho người dùng.
 */
public class VipPackageResponse {

    private Integer id;
    private String code;
    private String name;
    private Integer durationDays;
    private Long price;
    private String description;
    private Boolean isActive;
    private Integer sortOrder;

    public VipPackageResponse(VipPackage vipPackage) {
        this.id = vipPackage.getId();
        this.code = vipPackage.getCode();
        this.name = vipPackage.getName();
        this.durationDays = vipPackage.getDurationDays();
        this.price = vipPackage.getPrice();
        this.description = vipPackage.getDescription();
        this.isActive = vipPackage.getIsActive();
        this.sortOrder = vipPackage.getSortOrder();
    }

    public Integer getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public Integer getDurationDays() {
        return durationDays;
    }

    public Long getPrice() {
        return price;
    }

    public String getDescription() {
        return description;
    }

    public Boolean getIsActive() {
        return isActive;
    }

    public Integer getSortOrder() {
        return sortOrder;
    }
}
