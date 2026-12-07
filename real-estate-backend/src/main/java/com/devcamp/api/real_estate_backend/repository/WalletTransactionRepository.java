
package com.devcamp.api.real_estate_backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.devcamp.api.real_estate_backend.model.WalletTransaction;

// Truy vấn dữ liệu giao dịch ví.
public interface WalletTransactionRepository
        extends JpaRepository<WalletTransaction, Integer> {

    // Tìm nhân viên theo điều kiện.
    Page<WalletTransaction> findByEmployeeIdOrderByIdDesc(
            Integer employeeId,
            Pageable pageable);

    @Query(value = """
            SELECT t FROM WalletTransaction t, Employee e
            WHERE t.employeeId = e.employeeID
              AND (:keyword IS NULL
                OR LOWER(e.username) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(e.lastName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(e.firstName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(t.referenceCode) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(t.description) LIKE LOWER(CONCAT('%', :keyword, '%')))
            """, countQuery = """
            SELECT COUNT(t) FROM WalletTransaction t, Employee e
            WHERE t.employeeId = e.employeeID
              AND (:keyword IS NULL
                OR LOWER(e.username) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(e.lastName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(e.firstName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(t.referenceCode) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(t.description) LIKE LOWER(CONCAT('%', :keyword, '%')))
            """)
    Page<WalletTransaction> searchTransactions(
            @Param("keyword") String keyword,
            Pageable pageable);

    @Query("""
            SELECT COALESCE(SUM(t.amount), 0)
            FROM WalletTransaction t
            WHERE t.type = :type AND t.status = 'SUCCESS'
            """)
    Long sumAmountByType(@Param("type") String type);
}
