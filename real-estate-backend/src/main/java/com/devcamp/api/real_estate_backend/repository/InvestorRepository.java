
package com.devcamp.api.real_estate_backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.devcamp.api.real_estate_backend.model.Investor;

// Truy vấn dữ liệu chủ đầu tư.
@Repository
public interface InvestorRepository extends JpaRepository<Investor, Integer> {

    @Query("""
            SELECT i FROM Investor i
            WHERE LOWER(i.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(i.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(i.phone) LIKE LOWER(CONCAT('%', :keyword, '%'))
            """)
    Page<Investor> searchInvestors(
            @Param("keyword") String keyword,
            Pageable pageable);
}
