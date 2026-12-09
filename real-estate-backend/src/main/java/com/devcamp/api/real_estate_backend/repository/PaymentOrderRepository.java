
package com.devcamp.api.real_estate_backend.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.devcamp.api.real_estate_backend.model.PaymentOrder;

// Truy vấn dữ liệu đơn thanh toán.
public interface PaymentOrderRepository
        extends JpaRepository<PaymentOrder, Integer> {

    // Dùng native query để tránh Hibernate sinh "FOR UPDATE OF <alias>"
    // (MySQL/TiDB không hiểu alias trong mệnh đề OF).
    @Query(value = """
            SELECT * FROM payment_orders
            WHERE order_code = :orderCode
              AND employee_id = :employeeId
            FOR UPDATE
            """, nativeQuery = true)
    Optional<PaymentOrder> findForUpdateByOrderCodeAndEmployeeId(
            @Param("orderCode") String orderCode,
            @Param("employeeId") Integer employeeId);

    @Query(value = """
            SELECT * FROM payment_orders
            WHERE order_code = :orderCode
            FOR UPDATE
            """, nativeQuery = true)
    Optional<PaymentOrder> findForUpdateByOrderCode(
            @Param("orderCode") String orderCode);

    // Kiểm tra đơn thanh toán có tồn tại theo điều kiện.
    boolean existsByOrderCode(String orderCode);
}
