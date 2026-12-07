
package com.devcamp.api.real_estate_backend.repository;

import java.time.LocalDateTime;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.devcamp.api.real_estate_backend.model.VipSubscription;

// Truy vấn dữ liệu đăng ký VIP.
public interface VipSubscriptionRepository
        extends JpaRepository<VipSubscription, Integer> {

    // Tìm nhân viên.
    Optional<VipSubscription> findFirstByEmployeeIdAndStatusAndStartAtLessThanEqualAndEndAtGreaterThanOrderByEndAtDesc(
            Integer employeeId,
            String status,
            LocalDateTime startAt,
            LocalDateTime endAt);

    // Kiểm tra gói VIP có tồn tại theo điều kiện.
    boolean existsByPackageId(Integer packageId);

    @Query(value = """
            SELECT s FROM VipSubscription s, Employee e, VipPackage p
            WHERE s.employeeId = e.employeeID
              AND s.packageId = p.id
              AND (:keyword IS NULL
                OR LOWER(e.username) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(e.lastName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(e.firstName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(p.name) LIKE LOWER(CONCAT('%', :keyword, '%')))
            """, countQuery = """
            SELECT COUNT(s) FROM VipSubscription s, Employee e, VipPackage p
            WHERE s.employeeId = e.employeeID
              AND s.packageId = p.id
              AND (:keyword IS NULL
                OR LOWER(e.username) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(e.lastName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(e.firstName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(p.name) LIKE LOWER(CONCAT('%', :keyword, '%')))
            """)
    Page<VipSubscription> searchSubscriptions(
            @Param("keyword") String keyword,
            Pageable pageable);

    @Query("""
            SELECT COUNT(s) FROM VipSubscription s
            WHERE s.status = 'ACTIVE'
              AND s.startAt <= :now
              AND s.endAt > :now
            """)
    long countActive(@Param("now") LocalDateTime now);
}
