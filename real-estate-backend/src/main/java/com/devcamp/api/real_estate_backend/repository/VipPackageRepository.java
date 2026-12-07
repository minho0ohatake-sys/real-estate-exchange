
package com.devcamp.api.real_estate_backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.devcamp.api.real_estate_backend.model.VipPackage;

// Truy vấn dữ liệu gói VIP.
public interface VipPackageRepository
        extends JpaRepository<VipPackage, Integer> {

    // Tìm đơn thanh toán theo điều kiện.
    List<VipPackage> findByIsActiveTrueOrderBySortOrderAscIdAsc();

    // Tìm gói VIP theo điều kiện.
    Optional<VipPackage> findByIdAndIsActiveTrue(Integer id);

    // Tìm gói VIP theo điều kiện.
    Optional<VipPackage> findByCode(String code);

    // Kiểm tra gói VIP có tồn tại theo điều kiện.
    boolean existsByCodeAndIdNot(String code, Integer id);
}
