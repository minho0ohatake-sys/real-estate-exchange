
package com.devcamp.api.real_estate_backend.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.devcamp.api.real_estate_backend.model.PaymentOrder;

import jakarta.persistence.LockModeType;

// Truy vấn dữ liệu đơn thanh toán.
public interface PaymentOrderRepository
        extends JpaRepository<PaymentOrder, Integer> {

    // Khóa đơn nạp để chống xác nhận/cộng tiền hai lần.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT p FROM PaymentOrder p
            WHERE p.orderCode = :orderCode
              AND p.employeeId = :employeeId
            """)
    Optional<PaymentOrder> findForUpdateByOrderCodeAndEmployeeId(
            @Param("orderCode") String orderCode,
            @Param("employeeId") Integer employeeId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT p FROM PaymentOrder p
            WHERE p.orderCode = :orderCode
            """)
    Optional<PaymentOrder> findForUpdateByOrderCode(
            @Param("orderCode") String orderCode);

    // Kiểm tra đơn thanh toán có tồn tại theo điều kiện.
    boolean existsByOrderCode(String orderCode);
}
