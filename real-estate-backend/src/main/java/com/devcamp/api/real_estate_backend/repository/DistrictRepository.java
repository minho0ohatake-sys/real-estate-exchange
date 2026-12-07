
package com.devcamp.api.real_estate_backend.repository;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.devcamp.api.real_estate_backend.model.District;

// Truy vấn dữ liệu quận/huyện.
public interface DistrictRepository
        extends JpaRepository<District, Integer> {

    // Tìm tỉnh/thành phố theo điều kiện.
    List<District> findByProvinceId(Integer provinceId);

    // Tìm tỉnh/thành phố theo điều kiện.
    Page<District> findByProvinceId(Integer provinceId, Pageable pageable);

    // Kiểm tra tỉnh/thành phố có tồn tại theo điều kiện.
    boolean existsByProvinceId(Integer provinceId);

    // Tìm quận/huyện theo tên hoặc loại đơn vị hành chính.
    @Query("""
            SELECT d FROM District d
            WHERE LOWER(d.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(d.prefix) LIKE LOWER(CONCAT('%', :keyword, '%'))
            """)
    Page<District> searchDistricts(
            @Param("keyword") String keyword,
            Pageable pageable);
}
