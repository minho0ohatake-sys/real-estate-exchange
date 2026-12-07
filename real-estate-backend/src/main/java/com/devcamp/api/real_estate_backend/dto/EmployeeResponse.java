
package com.devcamp.api.real_estate_backend.dto;

import java.time.LocalDateTime;

import com.devcamp.api.real_estate_backend.model.Employee;

// DTO cho nhân viên.
public class EmployeeResponse {

    private Integer employeeID;
    private String lastName;
    private String firstName;
    private String title;
    private String titleOfCourtesy;
    private LocalDateTime birthDate;
    private LocalDateTime hireDate;
    private String address;
    private String city;
    private String region;
    private String postalCode;
    private String country;
    private String homePhone;
    private String extension;
    private String photo;
    private String notes;
    private Integer reportsTo;
    private String username;
    private String email;
    private String activated;
    private String profile;
    private Integer userLevel;

    public EmployeeResponse(Employee employee) {
        this.employeeID = employee.getEmployeeID();
        this.lastName = employee.getLastName();
        this.firstName = employee.getFirstName();
        this.title = employee.getTitle();
        this.titleOfCourtesy = employee.getTitleOfCourtesy();
        this.birthDate = employee.getBirthDate();
        this.hireDate = employee.getHireDate();
        this.address = employee.getAddress();
        this.city = employee.getCity();
        this.region = employee.getRegion();
        this.postalCode = employee.getPostalCode();
        this.country = employee.getCountry();
        this.homePhone = employee.getHomePhone();
        this.extension = employee.getExtension();
        this.photo = employee.getPhoto();
        this.notes = employee.getNotes();
        this.reportsTo = employee.getReportsTo();
        this.username = employee.getUsername();
        this.email = employee.getEmail();
        this.activated = employee.getActivated();
        this.profile = employee.getProfile();
        this.userLevel = employee.getUserLevel();
    }

    public Integer getEmployeeID() {
        return employeeID;
    }

    public String getLastName() {
        return lastName;
    }

    public String getFirstName() {
        return firstName;
    }

    public String getTitle() {
        return title;
    }

    public String getTitleOfCourtesy() {
        return titleOfCourtesy;
    }

    public LocalDateTime getBirthDate() {
        return birthDate;
    }

    public LocalDateTime getHireDate() {
        return hireDate;
    }

    public String getAddress() {
        return address;
    }

    public String getCity() {
        return city;
    }

    public String getRegion() {
        return region;
    }

    public String getPostalCode() {
        return postalCode;
    }

    public String getCountry() {
        return country;
    }

    public String getHomePhone() {
        return homePhone;
    }

    public String getExtension() {
        return extension;
    }

    public String getPhoto() {
        return photo;
    }

    public String getNotes() {
        return notes;
    }

    public Integer getReportsTo() {
        return reportsTo;
    }

    public String getUsername() {
        return username;
    }

    public String getEmail() {
        return email;
    }

    public String getActivated() {
        return activated;
    }

    public String getProfile() {
        return profile;
    }

    public Integer getUserLevel() {
        return userLevel;
    }
}
