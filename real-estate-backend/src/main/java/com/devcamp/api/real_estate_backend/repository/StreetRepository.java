
package com.devcamp.api.real_estate_backend.repository;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.devcamp.api.real_estate_backend.model.Street;

// Truy vấn dữ liệu đường/phố.
public interface StreetRepository
        extends JpaRepository<Street, Integer> {

    // Tìm quận/huyện theo điều kiện.
    List<Street> findByDistrictId(Integer districtId);

    // Tìm quận/huyện theo điều kiện.
    Page<Street> findByDistrictId(Integer districtId, Pageable pageable);

    // Kiểm tra quận/huyện có tồn tại theo điều kiện.
    boolean existsByDistrictId(Integer districtId);

    // Tìm đường/phố theo tên hoặc loại đơn vị hành chính.
    @Query("""
            SELECT s FROM Street s
            WHERE LOWER(s.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(s.prefix) LIKE LOWER(CONCAT('%', :keyword, '%'))
            """)
    Page<Street> searchStreets(
            @Param("keyword") String keyword,
            Pageable pageable);

    // Đồng bộ tỉnh/thành phố cho toàn bộ đường/phố khi quận/huyện đổi tỉnh.
    @Modifying
    @Query("""
            UPDATE Street s
            SET s.provinceId = :provinceId
            WHERE s.districtId = :districtId
            """)
    int updateProvinceIdByDistrictId(
            @Param("districtId") Integer districtId,
            @Param("provinceId") Integer provinceId);
}
