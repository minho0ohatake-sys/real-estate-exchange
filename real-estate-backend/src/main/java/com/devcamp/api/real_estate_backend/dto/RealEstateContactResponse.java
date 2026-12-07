package com.devcamp.api.real_estate_backend.dto;

// Chỉ trả về thông tin cần thiết để liên hệ người đăng tin.
public class RealEstateContactResponse {

    private Integer realEstateId;
    private String title;
    private String fullName;
    private String email;

    public RealEstateContactResponse(
            Integer realEstateId,
            String title,
            String fullName,
            String email) {
        this.realEstateId = realEstateId;
        this.title = title;
        this.fullName = fullName;
        this.email = email;
    }

    public Integer getRealEstateId() {
        return realEstateId;
    }

    public String getTitle() {
        return title;
    }

    public String getFullName() {
        return fullName;
    }

    public String getEmail() {
        return email;
    }
}