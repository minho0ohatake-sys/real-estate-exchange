package com.devcamp.api.real_estate_backend.dto;

import com.devcamp.api.real_estate_backend.model.Project;

/**
 * Thông tin rút gọn của dự án dùng cho ô chọn dự án khi đăng tin.
 */
public class ProjectLookupResponse {

    private Integer id;
    private String name;
    private Integer provinceId;
    private Integer districtId;
    private Integer wardId;
    private Integer streetId;
    private String address;

    public ProjectLookupResponse(Project project) {
        this.id = project.getId();
        this.name = project.getName();
        this.provinceId = project.getProvinceId();
        this.districtId = project.getDistrictId();
        this.wardId = project.getWardId();
        this.streetId = project.getStreetId();
        this.address = project.getAddress();
    }

    public Integer getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public Integer getProvinceId() {
        return provinceId;
    }

    public Integer getDistrictId() {
        return districtId;
    }

    public Integer getWardId() {
        return wardId;
    }

    public Integer getStreetId() {
        return streetId;
    }

    public String getAddress() {
        return address;
    }
}
