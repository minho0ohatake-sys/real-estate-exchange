
package com.devcamp.api.real_estate_backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.devcamp.api.real_estate_backend.model.Province;

// Truy vấn dữ liệu tỉnh/thành phố.
public interface ProvinceRepository
        extends JpaRepository<Province, Integer> {

    // Tìm tỉnh/thành phố theo tên hoặc mã.
    @Query("""
            SELECT p FROM Province p
            WHERE LOWER(p.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(p.code) LIKE LOWER(CONCAT('%', :keyword, '%'))
            """)
    Page<Province> searchProvinces(
            @Param("keyword") String keyword,
            Pageable pageable);
}
