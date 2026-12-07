
package com.devcamp.api.real_estate_backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.devcamp.api.real_estate_backend.model.Employee;

// Truy vấn dữ liệu nhân viên.
@Repository
public interface EmployeeRepository extends JpaRepository<Employee, Integer> {

        @Query("""
                        SELECT e FROM Employee e
                        WHERE LOWER(e.lastName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                           OR LOWER(e.firstName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                           OR LOWER(e.username) LIKE LOWER(CONCAT('%', :keyword, '%'))
                           OR LOWER(e.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
                           OR LOWER(e.city) LIKE LOWER(CONCAT('%', :keyword, '%'))
                        """)
        Page<Employee> searchEmployees(
                        @Param("keyword") String keyword,
                        Pageable pageable);

        // Kiểm tra nhân viên có tồn tại theo điều kiện.
        boolean existsByUsername(String username);

        // Kiểm tra nhân viên có tồn tại theo điều kiện.
        boolean existsByEmail(String email);

        // Tìm nhân viên theo điều kiện.
        Optional<Employee> findByUsername(String username);

        // Tìm nhân viên theo điều kiện.
        Optional<Employee> findById(Integer employeeID);

        // Danh sách nhân viên trực thuộc một người quản lý.
        List<Employee> findByReportsTo(Integer reportsTo);
}
