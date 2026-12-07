
package com.devcamp.api.real_estate_backend.repository;

import java.time.LocalDate;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.devcamp.api.real_estate_backend.model.DailyPostUsage;
import com.devcamp.api.real_estate_backend.model.DailyPostUsageId;

// Truy vấn dữ liệu lượt đăng tin trong ngày.
public interface DailyPostUsageRepository
        extends JpaRepository<DailyPostUsage, DailyPostUsageId> {

    // Tìm nhân viên theo điều kiện.
    Optional<DailyPostUsage> findByEmployeeIdAndUsageDate(
            Integer employeeId,
            LocalDate usageDate);

    @Modifying
    @Query(value = """
            INSERT IGNORE INTO daily_post_usage
                (employee_id, usage_date, used_count)
            VALUES (:employeeId, :usageDate, 0)
            """, nativeQuery = true)
    int insertIfAbsent(
            @Param("employeeId") Integer employeeId,
            @Param("usageDate") LocalDate usageDate);

    /**
     * Tăng số đếm nếu vẫn còn lượt.
     * Trả về 1 nếu tăng thành công, 0 nếu đã đạt giới hạn.
     */
    @Modifying
    @Query(value = """
            UPDATE daily_post_usage
            SET used_count = used_count + 1
            WHERE employee_id = :employeeId
              AND usage_date = :usageDate
              AND used_count < :limit
            """, nativeQuery = true)
    int incrementIfBelowLimit(
            @Param("employeeId") Integer employeeId,
            @Param("usageDate") LocalDate usageDate,
            @Param("limit") int limit);

    /**
     * Tăng số đếm không giới hạn.
     * Dùng khi tài khoản đang có VIP.
     */
    @Modifying
    @Query(value = """
            UPDATE daily_post_usage
            SET used_count = used_count + 1
            WHERE employee_id = :employeeId
              AND usage_date = :usageDate
            """, nativeQuery = true)
    int incrementUnlimited(
            @Param("employeeId") Integer employeeId,
            @Param("usageDate") LocalDate usageDate);
}
