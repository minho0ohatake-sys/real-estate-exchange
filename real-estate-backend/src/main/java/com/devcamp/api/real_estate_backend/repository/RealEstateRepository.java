
package com.devcamp.api.real_estate_backend.repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.devcamp.api.real_estate_backend.model.RealEstate;
import org.springframework.data.jpa.repository.EntityGraph;

// Truy vấn dữ liệu bất động sản.
public interface RealEstateRepository
                extends JpaRepository<RealEstate, Integer> {

        // Tải quan hệ project ngay trong truy vấn tìm kiếm để tránh lỗi LAZY
        // khi Jackson chuyển kết quả bất động sản thành JSON sau khi session đóng.
        @EntityGraph(attributePaths = { "project" })
        @Query(value = """
                        SELECT r FROM RealEstate r
                        WHERE (:keyword IS NULL
                            OR LOWER(r.title) LIKE LOWER(CONCAT('%', :keyword, '%'))
                            OR LOWER(r.address) LIKE LOWER(CONCAT('%', :keyword, '%'))
                            OR EXISTS (
                                SELECT 1 FROM Province pv
                                WHERE pv.id = r.provinceId
                                  AND LOWER(pv.name) LIKE LOWER(CONCAT('%', :keyword, '%')))
                            OR EXISTS (
                                SELECT 1 FROM District dt
                                WHERE dt.id = r.districtId
                                  AND LOWER(dt.name) LIKE LOWER(CONCAT('%', :keyword, '%')))
                            OR EXISTS (
                                SELECT 1 FROM Ward wd
                                WHERE wd.id = r.wardsId
                                  AND LOWER(wd.name) LIKE LOWER(CONCAT('%', :keyword, '%')))
                            OR EXISTS (
                                SELECT 1 FROM Street st
                                WHERE st.id = r.streetId
                                  AND LOWER(st.name) LIKE LOWER(CONCAT('%', :keyword, '%')))
                            OR EXISTS (
                                SELECT 1 FROM Project pj
                                WHERE pj.id = r.project.id
                                  AND LOWER(pj.name) LIKE LOWER(CONCAT('%', :keyword, '%'))))
                        AND (:minPrice IS NULL OR r.price >= :minPrice)
                        AND (:maxPrice IS NULL OR r.price <= :maxPrice)
                        AND (:type IS NULL OR r.type = :type)
                        AND (:request IS NULL OR r.request = :request)
                        AND (:provinceId IS NULL OR r.provinceId = :provinceId)
                        AND (:minAcreage IS NULL OR r.acreage >= :minAcreage)
                        AND (:maxAcreage IS NULL OR r.acreage <= :maxAcreage)
                        AND r.approvalStatus = 'APPROVED'
                        AND r.isDeleted = false
                        """, countQuery = """
                        SELECT COUNT(r) FROM RealEstate r
                        WHERE (:keyword IS NULL
                            OR LOWER(r.title) LIKE LOWER(CONCAT('%', :keyword, '%'))
                            OR LOWER(r.address) LIKE LOWER(CONCAT('%', :keyword, '%'))
                            OR EXISTS (
                                SELECT 1 FROM Province pv
                                WHERE pv.id = r.provinceId
                                  AND LOWER(pv.name) LIKE LOWER(CONCAT('%', :keyword, '%')))
                            OR EXISTS (
                                SELECT 1 FROM District dt
                                WHERE dt.id = r.districtId
                                  AND LOWER(dt.name) LIKE LOWER(CONCAT('%', :keyword, '%')))
                            OR EXISTS (
                                SELECT 1 FROM Ward wd
                                WHERE wd.id = r.wardsId
                                  AND LOWER(wd.name) LIKE LOWER(CONCAT('%', :keyword, '%')))
                            OR EXISTS (
                                SELECT 1 FROM Street st
                                WHERE st.id = r.streetId
                                  AND LOWER(st.name) LIKE LOWER(CONCAT('%', :keyword, '%')))
                            OR EXISTS (
                                SELECT 1 FROM Project pj
                                WHERE pj.id = r.project.id
                                  AND LOWER(pj.name) LIKE LOWER(CONCAT('%', :keyword, '%'))))
                        AND (:minPrice IS NULL OR r.price >= :minPrice)
                        AND (:maxPrice IS NULL OR r.price <= :maxPrice)
                        AND (:type IS NULL OR r.type = :type)
                        AND (:request IS NULL OR r.request = :request)
                        AND (:provinceId IS NULL OR r.provinceId = :provinceId)
                        AND (:minAcreage IS NULL OR r.acreage >= :minAcreage)
                        AND (:maxAcreage IS NULL OR r.acreage <= :maxAcreage)
                        AND r.approvalStatus = 'APPROVED'
                        AND r.isDeleted = false
                        """)
        Page<RealEstate> searchRealEstates(
                        @Param("keyword") String keyword,
                        @Param("minPrice") Long minPrice,
                        @Param("maxPrice") Long maxPrice,
                        @Param("type") Integer type,
                        @Param("request") Integer request,
                        @Param("provinceId") Integer provinceId,
                        @Param("minAcreage") BigDecimal minAcreage,
                        @Param("maxAcreage") BigDecimal maxAcreage,
                        Pageable pageable);

        // Tìm bất động sản theo điều kiện.
        @EntityGraph(attributePaths = { "project" })
        Page<RealEstate> findByCreateBy(
                        Integer createBy,
                        Pageable pageable);

        // Lấy danh sách tin chưa bị xóa mềm của một người đăng.
        @EntityGraph(attributePaths = { "project" })
        Page<RealEstate> findByCreateByAndIsDeletedFalse(
                        Integer createBy,
                        Pageable pageable);

        // Tìm các tin chưa bị xóa mềm.
        @EntityGraph(attributePaths = { "project" })
        Page<RealEstate> findByIsDeletedFalse(Pageable pageable);

        // Tin đã duyệt, chưa xóa, thuộc một dự án cụ thể.
        @EntityGraph(attributePaths = { "project" })
        Page<RealEstate> findByProject_IdAndApprovalStatusAndIsDeletedFalse(
                        Integer projectId,
                        String approvalStatus,
                        Pageable pageable);

        // Danh sách tin đã duyệt, chưa bị xóa mềm.
        @EntityGraph(attributePaths = { "project" })
        Page<RealEstate> findByApprovalStatusAndIsDeletedFalse(
                        String approvalStatus,
                        Pageable pageable);

        // Đếm số tin theo trạng thái duyệt, phục vụ chuông thông báo admin.
        long countByApprovalStatusAndIsDeletedFalse(
                        String approvalStatus);

        // Tìm tin theo ID, chỉ lấy tin đã duyệt và chưa bị xóa mềm.
        @EntityGraph(attributePaths = { "project" })
        Optional<RealEstate> findByIdAndApprovalStatusAndIsDeletedFalse(
                        Integer id,
                        String approvalStatus);

        // Lấy danh sách tất cả tin đã bị xóa mềm.
        @EntityGraph(attributePaths = { "project" })
        Page<RealEstate> findByIsDeletedTrue(Pageable pageable);

        // Lấy danh sách tin đã xóa mềm của một người đăng.
        @EntityGraph(attributePaths = { "project" })
        Page<RealEstate> findByCreateByAndIsDeletedTrue(
                        Integer createBy,
                        Pageable pageable);

        // Tìm tin đã bị xóa mềm theo ID.
        @EntityGraph(attributePaths = { "project" })
        Optional<RealEstate> findByIdAndIsDeletedTrue(Integer id);

        // Tìm tin chưa bị xóa mềm theo ID.
        @EntityGraph(attributePaths = { "project" })
        Optional<RealEstate> findByIdAndIsDeletedFalse(Integer id);

        // Ghi đè findById để tải sẵn quan hệ project, tránh lỗi LAZY khi
        // Jackson chuyển kết quả thành JSON sau khi session đã đóng.
        @Override
        @EntityGraph(attributePaths = { "project" })
        Optional<RealEstate> findById(Integer id);

        // Kiểm tra dự án còn tin bất động sản liên kết hay không.
        // Bao gồm cả tin đã xóa mềm vì bản ghi vẫn tồn tại trong database.
        boolean existsByProject_Id(Integer projectId);

        // Kiểm tra địa giới còn được tin bất động sản tham chiếu hay không.
        boolean existsByProvinceId(Integer provinceId);

        // Kiểm tra quận/huyện có tồn tại theo điều kiện.
        boolean existsByDistrictId(Integer districtId);

        // Kiểm tra phường/xã có tồn tại theo điều kiện.
        boolean existsByWardsId(Integer wardsId);

        // Kiểm tra đường/phố có tồn tại theo điều kiện.
        boolean existsByStreetId(Integer streetId);

        // Lấy danh sách bất động sản của một khách hàng.
        // Tải sẵn project để tránh lỗi LAZY khi serialize JSON.
        @EntityGraph(attributePaths = { "project" })
        Page<RealEstate> findByCustomerId(
                        Integer customerId,
                        Pageable pageable);

        // Kiểm tra khách hàng còn bất động sản hay không.
        // Dùng trước khi xóa để trả về thông báo thân thiện thay vì lỗi FK.
        boolean existsByCustomerId(Integer customerId);

        // Đếm số bất động sản của một khách hàng.
        long countByCustomerId(Integer customerId);

        // Danh sách tin dành cho ADMIN/HOME_SELLER.
        // allCreators = true: ADMIN xem tất cả.
        // allCreators = false: HOME_SELLER chỉ xem các creatorId thuộc phạm vi.
        @EntityGraph(attributePaths = { "project" })
        @Query(value = """
                        SELECT r FROM RealEstate r
                        WHERE r.isDeleted = false
                          AND (:keyword IS NULL
                            OR LOWER(r.title) LIKE LOWER(CONCAT('%', :keyword, '%'))
                            OR LOWER(r.address) LIKE LOWER(CONCAT('%', :keyword, '%')))
                          AND (:status IS NULL OR r.approvalStatus = :status)
                          AND (:provinceId IS NULL OR r.provinceId = :provinceId)
                          AND (:type IS NULL OR r.type = :type)
                          AND (:request IS NULL OR r.request = :request)
                          AND (:allCreators = true OR r.createBy IN :creatorIds)
                        """, countQuery = """
                        SELECT COUNT(r) FROM RealEstate r
                        WHERE r.isDeleted = false
                          AND (:keyword IS NULL
                            OR LOWER(r.title) LIKE LOWER(CONCAT('%', :keyword, '%'))
                            OR LOWER(r.address) LIKE LOWER(CONCAT('%', :keyword, '%')))
                          AND (:status IS NULL OR r.approvalStatus = :status)
                          AND (:provinceId IS NULL OR r.provinceId = :provinceId)
                          AND (:type IS NULL OR r.type = :type)
                          AND (:request IS NULL OR r.request = :request)
                          AND (:allCreators = true OR r.createBy IN :creatorIds)
                        """)
        Page<RealEstate> searchStaffRealEstates(
                        @Param("keyword") String keyword,
                        @Param("status") String status,
                        @Param("provinceId") Integer provinceId,
                        @Param("type") Integer type,
                        @Param("request") Integer request,
                        @Param("allCreators") boolean allCreators,
                        @Param("creatorIds") List<Integer> creatorIds,
                        Pageable pageable);

        // Tin chờ duyệt trong phạm vi của ADMIN/HOME_SELLER.
        @EntityGraph(attributePaths = { "project" })
        @Query(value = """
                        SELECT r FROM RealEstate r
                        WHERE r.approvalStatus = 'PENDING'
                          AND r.isDeleted = false
                          AND (:allCreators = true OR r.createBy IN :creatorIds)
                        """, countQuery = """
                        SELECT COUNT(r) FROM RealEstate r
                        WHERE r.approvalStatus = 'PENDING'
                          AND r.isDeleted = false
                          AND (:allCreators = true OR r.createBy IN :creatorIds)
                        """)
        Page<RealEstate> findPendingForStaff(
                        @Param("allCreators") boolean allCreators,
                        @Param("creatorIds") List<Integer> creatorIds,
                        Pageable pageable);

        @Query("""
                        SELECT COUNT(r) FROM RealEstate r
                        WHERE r.approvalStatus = 'PENDING'
                          AND r.isDeleted = false
                          AND (:allCreators = true OR r.createBy IN :creatorIds)
                        """)
        long countPendingForStaff(
                        @Param("allCreators") boolean allCreators,
                        @Param("creatorIds") List<Integer> creatorIds);

        // Tin chờ duyệt của một nhóm người đăng.
        @EntityGraph(attributePaths = { "project" })
        Page<RealEstate> findByApprovalStatusAndIsDeletedFalseAndCreateByIn(
                        String approvalStatus,
                        List<Integer> createBy,
                        Pageable pageable);

        // Thùng rác trong phạm vi của HOME_SELLER.
        @EntityGraph(attributePaths = { "project" })
        Page<RealEstate> findByCreateByInAndIsDeletedTrue(
                        List<Integer> createBy,
                        Pageable pageable);

        /**
         * Đếm số bất động sản theo danh sách khách hàng trong một truy vấn.
         * Tránh N+1 khi hiển thị cột "Số bất động sản" ở trang quản trị.
         */
        @Query("""
                        SELECT r.customerId AS customerId, COUNT(r) AS total
                        FROM RealEstate r
                        WHERE r.customerId IN :customerIds
                        GROUP BY r.customerId
                        """)
        List<CustomerRealEstateCount> countByCustomerIds(
                        @Param("customerIds") List<Integer> customerIds);

        /**
         * Projection nhận kết quả đếm số bất động sản theo khách hàng.
         */
        interface CustomerRealEstateCount {
                Integer getCustomerId();

                Long getTotal();
        }
}
