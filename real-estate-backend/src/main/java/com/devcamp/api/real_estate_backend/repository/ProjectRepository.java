package com.devcamp.api.real_estate_backend.repository;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.devcamp.api.real_estate_backend.model.Project;

// Truy vấn dữ liệu dự án.
public interface ProjectRepository
        extends JpaRepository<Project, Integer> {

    // Tìm dự án theo điều kiện.
    Page<Project> findByApprovalStatus(
            String approvalStatus,
            Pageable pageable);

    @Query("""
            SELECT p FROM Project p
            WHERE (:keyword IS NULL
                OR LOWER(p.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(p.address) LIKE LOWER(CONCAT('%', :keyword, '%')))
            AND (:provinceId IS NULL OR p.provinceId = :provinceId)
            AND (:districtId IS NULL OR p.districtId = :districtId)
            AND (:approvalStatus IS NULL
                OR p.approvalStatus = :approvalStatus)
            """)
    Page<Project> searchProjects(
            @Param("keyword") String keyword,
            @Param("provinceId") Integer provinceId,
            @Param("districtId") Integer districtId,
            @Param("approvalStatus") String approvalStatus,
            Pageable pageable);

    @Query("""
            SELECT p FROM Project p
            WHERE (:keyword IS NULL
                OR LOWER(p.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(p.address) LIKE LOWER(CONCAT('%', :keyword, '%')))
            AND (:approvalStatus IS NULL
                OR p.approvalStatus = :approvalStatus)
            """)
    Page<Project> searchAllProjects(
            @Param("keyword") String keyword,
            @Param("approvalStatus") String approvalStatus,
            Pageable pageable);

    @Query("""
            SELECT p FROM Project p
            WHERE p.createdBy = :createdBy
            AND (:keyword IS NULL
                OR LOWER(p.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(p.address) LIKE LOWER(CONCAT('%', :keyword, '%')))
            AND (:approvalStatus IS NULL
                OR p.approvalStatus = :approvalStatus)
            """)
    Page<Project> searchMyProjects(
            @Param("createdBy") Integer createdBy,
            @Param("keyword") String keyword,
            @Param("approvalStatus") String approvalStatus,
            Pageable pageable);

    @Query("""
            SELECT p FROM Project p
            WHERE p.approvalStatus = 'APPROVED'
            AND (:provinceId IS NULL OR p.provinceId = :provinceId)
            AND (:districtId IS NULL OR p.districtId = :districtId)
            ORDER BY p.name ASC
            """)
    List<Project> findApprovedForLookup(
            @Param("provinceId") Integer provinceId,
            @Param("districtId") Integer districtId,
            Pageable pageable);

    // Kiểm tra dự án có tồn tại theo điều kiện.
    boolean existsByIdAndCreatedBy(Integer id, Integer createdBy);

    // Kiểm tra địa giới còn được dự án tham chiếu hay không.
    boolean existsByProvinceId(Integer provinceId);

    // Kiểm tra quận/huyện có tồn tại theo điều kiện.
    boolean existsByDistrictId(Integer districtId);

    // Kiểm tra phường/xã có tồn tại theo điều kiện.
    boolean existsByWardId(Integer wardId);

    // Kiểm tra đường/phố có tồn tại theo điều kiện.
    boolean existsByStreetId(Integer streetId);
}
