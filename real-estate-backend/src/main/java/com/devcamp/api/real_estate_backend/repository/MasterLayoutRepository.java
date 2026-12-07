package com.devcamp.api.real_estate_backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.devcamp.api.real_estate_backend.model.MasterLayout;

// Truy vấn dữ liệu mặt bằng.
@Repository
public interface MasterLayoutRepository
                extends JpaRepository<MasterLayout, Integer> {

        // Kiểm tra dự án có tồn tại theo điều kiện.
        boolean existsByProjectId(Integer projectId);

        /**
         * Tìm mặt bằng theo tên hoặc mô tả.
         */
        @Query("""
                        SELECT m FROM MasterLayout m
                        WHERE LOWER(m.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                           OR LOWER(COALESCE(m.description, ''))
                                LIKE LOWER(CONCAT('%', :keyword, '%'))
                        """)
        Page<MasterLayout> searchMasterLayouts(
                        @Param("keyword") String keyword,
                        Pageable pageable);
}
