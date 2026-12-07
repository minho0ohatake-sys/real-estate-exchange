
package com.devcamp.api.real_estate_backend.model;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

// Entity ánh xạ bảng nhân viên.
@Entity
@Table(name = "employees")
public class Employee {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "`EmployeeID`")
    private Integer employeeID;

    @Column(name = "`LastName`", nullable = false, length = 20)
    private String lastName;

    @Column(name = "`FirstName`", nullable = false, length = 10)
    private String firstName;

    @Column(name = "`Title`", length = 30)
    private String title;

    @Column(name = "`TitleOfCourtesy`", length = 25)
    private String titleOfCourtesy;

    @Column(name = "`BirthDate`")
    private LocalDateTime birthDate;

    @Column(name = "`HireDate`")
    private LocalDateTime hireDate;

    @Column(name = "`Address`", length = 60)
    private String address;

    @Column(name = "`City`", length = 15)
    private String city;

    @Column(name = "`Region`", length = 15)
    private String region;

    @Column(name = "`PostalCode`", length = 10)
    private String postalCode;

    @Column(name = "`Country`", length = 15)
    private String country;

    @Column(name = "`HomePhone`", length = 24)
    private String homePhone;

    @Column(name = "`Extension`", length = 4)
    private String extension;

    @Column(name = "`Photo`", length = 500)
    private String photo;

    @Column(name = "`Notes`", columnDefinition = "longtext")
    private String notes;

    @Column(name = "`ReportsTo`")
    private Integer reportsTo;

    @Column(name = "`Username`", length = 50)
    private String username;

    // Chỉ cho phép ghi mật khẩu từ request, không bao giờ trả ra JSON.
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    @Column(name = "`Password`", length = 255)
    private String password;

    @Column(name = "`Email`", length = 255)
    private String email;

    @Column(name = "`Activated`", length = 1)
    private String activated;

    @Column(name = "`Profile`", columnDefinition = "longtext")
    private String profile;

    @Column(name = "`UserLevel`")
    private Integer userLevel = 0;

    public Employee() {
    }

    public Integer getEmployeeID() {
        return employeeID;
    }

    public void setEmployeeID(Integer employeeID) {
        this.employeeID = employeeID;
    }

    public String getLastName() {
        return lastName;
    }

    public void setLastName(String lastName) {
        this.lastName = lastName;
    }

    public String getFirstName() {
        return firstName;
    }

    public void setFirstName(String firstName) {
        this.firstName = firstName;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getTitleOfCourtesy() {
        return titleOfCourtesy;
    }

    public void setTitleOfCourtesy(String titleOfCourtesy) {
        this.titleOfCourtesy = titleOfCourtesy;
    }

    public LocalDateTime getBirthDate() {
        return birthDate;
    }

    public void setBirthDate(LocalDateTime birthDate) {
        this.birthDate = birthDate;
    }

    public LocalDateTime getHireDate() {
        return hireDate;
    }

    public void setHireDate(LocalDateTime hireDate) {
        this.hireDate = hireDate;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public String getRegion() {
        return region;
    }

    public void setRegion(String region) {
        this.region = region;
    }

    public String getPostalCode() {
        return postalCode;
    }

    public void setPostalCode(String postalCode) {
        this.postalCode = postalCode;
    }

    public String getCountry() {
        return country;
    }

    public void setCountry(String country) {
        this.country = country;
    }

    public String getHomePhone() {
        return homePhone;
    }

    public void setHomePhone(String homePhone) {
        this.homePhone = homePhone;
    }

    public String getExtension() {
        return extension;
    }

    public void setExtension(String extension) {
        this.extension = extension;
    }

    public String getPhoto() {
        return photo;
    }

    public void setPhoto(String photo) {
        this.photo = photo;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public Integer getReportsTo() {
        return reportsTo;
    }

    public void setReportsTo(Integer reportsTo) {
        this.reportsTo = reportsTo;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getActivated() {
        return activated;
    }

    public void setActivated(String activated) {
        this.activated = activated;
    }

    public String getProfile() {
        return profile;
    }

    public void setProfile(String profile) {
        this.profile = profile;
    }

    public Integer getUserLevel() {
        return userLevel;
    }

    public void setUserLevel(Integer userLevel) {
        this.userLevel = userLevel;
    }
}
