
package com.devcamp.api.real_estate_backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.devcamp.api.real_estate_backend.model.Customer;

// Truy vấn dữ liệu khách hàng.
public interface CustomerRepository
        extends JpaRepository<Customer, Integer> {

    @Query("""
            SELECT c FROM Customer c
            WHERE (:keyword IS NULL
                OR LOWER(c.contactName)
                    LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(c.email)
                    LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR c.mobile LIKE CONCAT('%', :keyword, '%'))
            """)
    Page<Customer> searchCustomers(
            @Param("keyword") String keyword,
            Pageable pageable);
}
