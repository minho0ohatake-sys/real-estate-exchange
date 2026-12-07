package com.devcamp.api.real_estate_backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.devcamp.api.real_estate_backend.model.RegionLink;

// Truy vấn dữ liệu liên kết vùng.
@Repository
public interface RegionLinkRepository extends JpaRepository<RegionLink, Integer> {

    /**
     * Tìm liên kết vùng theo tên, địa chỉ hoặc mô tả.
     * Dùng COALESCE để tránh lỗi khi các cột nullable.
     */
    @Query("""
            SELECT r FROM RegionLink r
            WHERE LOWER(r.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(COALESCE(r.address, ''))
                    LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(COALESCE(r.description, ''))
                    LIKE LOWER(CONCAT('%', :keyword, '%'))
            """)
    Page<RegionLink> searchRegionLinks(
            @Param("keyword") String keyword,
            Pageable pageable);
}
