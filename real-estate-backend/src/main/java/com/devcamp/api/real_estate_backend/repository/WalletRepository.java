
package com.devcamp.api.real_estate_backend.repository;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.devcamp.api.real_estate_backend.model.Wallet;

import jakarta.persistence.LockModeType;

// Truy vấn dữ liệu ví.
public interface WalletRepository extends JpaRepository<Wallet, Integer> {

    // Khóa ví trong transaction để tránh cập nhật số dư đồng thời.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT w FROM Wallet w WHERE w.employeeId = :employeeId")
    Optional<Wallet> findForUpdate(@Param("employeeId") Integer employeeId);

    @Query(value = """
            SELECT w FROM Wallet w, Employee e
            WHERE w.employeeId = e.employeeID
              AND (:keyword IS NULL
                OR LOWER(e.username) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(e.lastName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(e.firstName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(e.email) LIKE LOWER(CONCAT('%', :keyword, '%')))
            """, countQuery = """
            SELECT COUNT(w) FROM Wallet w, Employee e
            WHERE w.employeeId = e.employeeID
              AND (:keyword IS NULL
                OR LOWER(e.username) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(e.lastName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(e.firstName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(e.email) LIKE LOWER(CONCAT('%', :keyword, '%')))
            """)
    Page<Wallet> searchWallets(
            @Param("keyword") String keyword,
            Pageable pageable);

    // Tính tổng số dư của tất cả ví.
    @Query("SELECT COALESCE(SUM(w.balance), 0) FROM Wallet w")
    Long sumBalance();
}
