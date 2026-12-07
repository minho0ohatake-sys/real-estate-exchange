
package com.devcamp.api.real_estate_backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.devcamp.api.real_estate_backend.model.ConstructionContractor;

// Truy vấn dữ liệu nhà thầu xây dựng.
@Repository
public interface ConstructionContractorRepository
        extends JpaRepository<ConstructionContractor, Integer> {

    @Query("""
            SELECT c FROM ConstructionContractor c
            WHERE LOWER(c.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(c.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(c.phone) LIKE LOWER(CONCAT('%', :keyword, '%'))
            """)
    Page<ConstructionContractor> searchConstructionContractors(
            @Param("keyword") String keyword,
            Pageable pageable);
}
