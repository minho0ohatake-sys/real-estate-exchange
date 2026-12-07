
package com.devcamp.api.real_estate_backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.http.ResponseEntity;

import com.devcamp.api.real_estate_backend.model.Customer;
import com.devcamp.api.real_estate_backend.model.RealEstate;
import com.devcamp.api.real_estate_backend.service.CustomerService;

// REST API quản lý khách hàng.
@RestController
@CrossOrigin
@RequestMapping("/api/customers")
public class CustomerController {

    @Autowired
    private CustomerService customerService;

    @GetMapping
    public Page<Customer> getCustomers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return customerService.getCustomers(page, size);
    }

    @GetMapping("/{id}")
    public Customer getCustomerById(
            @PathVariable Integer id) {

        return customerService.getCustomerById(id);
    }

    /**
     * Lấy danh sách bất động sản thuộc một khách hàng.
     * GET /api/customers/{id}/real-estates?page=0&size=10
     */
    @GetMapping("/{id}/real-estates")
    public Page<RealEstate> getCustomerRealEstates(
            @PathVariable Integer id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return customerService.getCustomerRealEstates(id, page, size);
    }

    // Tìm kiếm khách hàng.
    @GetMapping("/search")
    public Page<Customer> searchCustomers(
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return customerService.searchCustomers(
                keyword, page, size);
    }

    // Tạo khách hàng.
    @PostMapping
    public Customer createCustomer(
            @RequestBody Customer customer) {

        return customerService.createCustomer(customer);
    }

    // Cập nhật khách hàng.
    @PutMapping("/{id}")
    public Customer updateCustomer(
            @PathVariable Integer id,
            @RequestBody Customer customer) {

        return customerService.updateCustomer(id, customer);
    }

    // Xóa khách hàng.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCustomer(
            @PathVariable Integer id) {

        customerService.deleteCustomer(id);

        return ResponseEntity.noContent().build();
    }
}
