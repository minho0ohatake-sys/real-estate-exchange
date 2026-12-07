
package com.devcamp.api.real_estate_backend.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

// Entity ánh xạ bảng dự án.
@Entity
@Table(name = "project")
public class Project {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "_name", length = 200)
    private String name;

    @Column(name = "_province_id")
    private Integer provinceId;

    @Column(name = "_district_id")
    private Integer districtId;

    @Column(name = "_ward_id")
    private Integer wardId;

    @Column(name = "_street_id")
    private Integer streetId;

    @Column(name = "address", length = 1000)
    private String address;

    @Column(name = "slogan", columnDefinition = "MEDIUMTEXT")
    private String slogan;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "acreage", precision = 20, scale = 2)
    private BigDecimal acreage;

    @Column(name = "construct_area", precision = 20, scale = 2)
    private BigDecimal constructArea;

    @Column(name = "num_block")
    private Short numBlock;

    @Column(name = "num_floors", length = 500)
    private String numFloors;

    @Column(name = "num_apartment")
    private Integer numApartment;

    @Column(name = "apartmentt_area", length = 500)
    private String apartmentArea;

    @Column(name = "investor")
    private Integer investor;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "investor", insertable = false, updatable = false)
    @JsonIgnore
    private Investor investorInfo;

    @Column(name = "construction_contractor")
    private Integer constructionContractor;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "construction_contractor", insertable = false, updatable = false)
    @JsonIgnore
    private ConstructionContractor constructionContractorInfo;

    @Column(name = "design unit")
    private Integer designUnit;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "design unit", insertable = false, updatable = false)
    @JsonIgnore
    private DesignUnit designUnitInfo;

    @Column(name = "utilities", length = 1000)
    private String utilities;

    @Column(name = "region_link", length = 1000)
    private String regionLink;

    @Column(name = "photo", length = 5000)
    private String photo;

    @Column(name = "_lat")
    private Double latitude;

    @Column(name = "_lng")
    private Double longitude;

    // Tài khoản tạo dự án. NULL là dự án có sẵn của hệ thống.
    @Column(name = "created_by")
    private Integer createdBy;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // PENDING / APPROVED / REJECTED.
    @Column(name = "approval_status", nullable = false, length = 20)
    private String approvalStatus;

    @Column(name = "approval_note", length = 1000)
    private String approvalNote;

    @OneToMany(mappedBy = "project")
    @JsonIgnore
    private List<RealEstate> realEstates;

    @OneToMany(mappedBy = "project")
    @JsonIgnore
    private List<MasterLayout> masterLayouts;

    public Project() {
    }

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public Integer getProvinceId() {
        return provinceId;
    }

    public void setProvinceId(Integer provinceId) {
        this.provinceId = provinceId;
    }

    public Integer getDistrictId() {
        return districtId;
    }

    public void setDistrictId(Integer districtId) {
        this.districtId = districtId;
    }

    public Integer getWardId() {
        return wardId;
    }

    public void setWardId(Integer wardId) {
        this.wardId = wardId;
    }

    public Integer getStreetId() {
        return streetId;
    }

    public void setStreetId(Integer streetId) {
        this.streetId = streetId;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getSlogan() {
        return slogan;
    }

    public void setSlogan(String slogan) {
        this.slogan = slogan;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public BigDecimal getAcreage() {
        return acreage;
    }

    public void setAcreage(BigDecimal acreage) {
        this.acreage = acreage;
    }

    public BigDecimal getConstructArea() {
        return constructArea;
    }

    public void setConstructArea(BigDecimal constructArea) {
        this.constructArea = constructArea;
    }

    public Short getNumBlock() {
        return numBlock;
    }

    public void setNumBlock(Short numBlock) {
        this.numBlock = numBlock;
    }

    public String getNumFloors() {
        return numFloors;
    }

    public void setNumFloors(String numFloors) {
        this.numFloors = numFloors;
    }

    public Integer getNumApartment() {
        return numApartment;
    }

    public void setNumApartment(Integer numApartment) {
        this.numApartment = numApartment;
    }

    public String getApartmentArea() {
        return apartmentArea;
    }

    public void setApartmentArea(String apartmentArea) {
        this.apartmentArea = apartmentArea;
    }

    public Integer getInvestor() {
        return investor;
    }

    public void setInvestor(Integer investor) {
        this.investor = investor;
    }

    public Integer getConstructionContractor() {
        return constructionContractor;
    }

    public void setConstructionContractor(Integer constructionContractor) {
        this.constructionContractor = constructionContractor;
    }

    public Integer getDesignUnit() {
        return designUnit;
    }

    public void setDesignUnit(Integer designUnit) {
        this.designUnit = designUnit;
    }

    public String getUtilities() {
        return utilities;
    }

    public void setUtilities(String utilities) {
        this.utilities = utilities;
    }

    public String getRegionLink() {
        return regionLink;
    }

    public void setRegionLink(String regionLink) {
        this.regionLink = regionLink;
    }

    public String getPhoto() {
        return photo;
    }

    public void setPhoto(String photo) {
        this.photo = photo;
    }

    public Double getLatitude() {
        return latitude;
    }

    public void setLatitude(Double latitude) {
        this.latitude = latitude;
    }

    public Double getLongitude() {
        return longitude;
    }

    public void setLongitude(Double longitude) {
        this.longitude = longitude;
    }

    public List<RealEstate> getRealEstates() {
        return realEstates;
    }

    public void setRealEstates(List<RealEstate> realEstates) {
        this.realEstates = realEstates;
    }

    public Investor getInvestorInfo() {
        return investorInfo;
    }

    public ConstructionContractor getConstructionContractorInfo() {
        return constructionContractorInfo;
    }

    public DesignUnit getDesignUnitInfo() {
        return designUnitInfo;
    }

    public Integer getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(Integer createdBy) {
        this.createdBy = createdBy;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public String getApprovalStatus() {
        return approvalStatus;
    }

    public void setApprovalStatus(String approvalStatus) {
        this.approvalStatus = approvalStatus;
    }

    public String getApprovalNote() {
        return approvalNote;
    }

    public void setApprovalNote(String approvalNote) {
        this.approvalNote = approvalNote;
    }

    public List<MasterLayout> getMasterLayouts() {
        return masterLayouts;
    }

    public void setMasterLayouts(List<MasterLayout> masterLayouts) {
        this.masterLayouts = masterLayouts;
    }
}
