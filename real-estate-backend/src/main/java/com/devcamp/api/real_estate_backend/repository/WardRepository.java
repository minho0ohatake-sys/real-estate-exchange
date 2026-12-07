
package com.devcamp.api.real_estate_backend.repository;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.devcamp.api.real_estate_backend.model.Ward;

// Truy vấn dữ liệu phường/xã.
public interface WardRepository
        extends JpaRepository<Ward, Integer> {

    // Tìm quận/huyện theo điều kiện.
    List<Ward> findByDistrictId(Integer districtId);

    // Tìm quận/huyện theo điều kiện.
    Page<Ward> findByDistrictId(Integer districtId, Pageable pageable);

    // Kiểm tra quận/huyện có tồn tại theo điều kiện.
    boolean existsByDistrictId(Integer districtId);

    // Tìm phường/xã theo tên hoặc loại đơn vị hành chính.
    @Query("""
            SELECT w FROM Ward w
            WHERE LOWER(w.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(w.prefix) LIKE LOWER(CONCAT('%', :keyword, '%'))
            """)
    Page<Ward> searchWards(
            @Param("keyword") String keyword,
            Pageable pageable);

    // Đồng bộ tỉnh/thành phố cho toàn bộ phường/xã khi quận/huyện đổi tỉnh.
    @Modifying
    @Query("""
            UPDATE Ward w
            SET w.provinceId = :provinceId
            WHERE w.districtId = :districtId
            """)
    int updateProvinceIdByDistrictId(
            @Param("districtId") Integer districtId,
            @Param("provinceId") Integer provinceId);
}
