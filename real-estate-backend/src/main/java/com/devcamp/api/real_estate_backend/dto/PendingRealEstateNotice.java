
package com.devcamp.api.real_estate_backend.dto;

import java.time.LocalDateTime;

/**
 * Thông tin rút gọn của tin đang chờ duyệt, dùng trong chuông admin.
 */
public class PendingRealEstateNotice {

    private Integer id;
    private String title;
    private String address;
    private Integer createBy;
    private LocalDateTime dateCreate;

    public PendingRealEstateNotice(
            Integer id,
            String title,
            String address,
            Integer createBy,
            LocalDateTime dateCreate) {

        this.id = id;
        this.title = title;
        this.address = address;
        this.createBy = createBy;
        this.dateCreate = dateCreate;
    }

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public Integer getCreateBy() {
        return createBy;
    }

    public void setCreateBy(Integer createBy) {
        this.createBy = createBy;
    }

    public LocalDateTime getDateCreate() {
        return dateCreate;
    }

    public void setDateCreate(LocalDateTime dateCreate) {
        this.dateCreate = dateCreate;
    }
}
