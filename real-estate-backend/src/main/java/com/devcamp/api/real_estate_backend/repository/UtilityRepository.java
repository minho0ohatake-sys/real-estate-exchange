
package com.devcamp.api.real_estate_backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.devcamp.api.real_estate_backend.model.Utility;

// Truy vấn dữ liệu tiện ích.
@Repository
public interface UtilityRepository extends JpaRepository<Utility, Integer> {

    @Query("""
            SELECT u FROM Utility u
            WHERE LOWER(u.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(u.description) LIKE LOWER(CONCAT('%', :keyword, '%'))
            """)
    Page<Utility> searchUtilities(
            @Param("keyword") String keyword,
            Pageable pageable);
}
