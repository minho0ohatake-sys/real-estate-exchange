
package com.devcamp.api.real_estate_backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.devcamp.api.real_estate_backend.model.DesignUnit;

// Truy vấn dữ liệu đơn vị thiết kế.
@Repository
public interface DesignUnitRepository
        extends JpaRepository<DesignUnit, Integer> {

    @Query("""
            SELECT d FROM DesignUnit d
            WHERE LOWER(d.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(d.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(d.phone) LIKE LOWER(CONCAT('%', :keyword, '%'))
            """)
    Page<DesignUnit> searchDesignUnits(
            @Param("keyword") String keyword,
            Pageable pageable);
}
