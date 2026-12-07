
package com.devcamp.api.real_estate_backend.service;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.devcamp.api.real_estate_backend.dto.VipPackageResponse;
import com.devcamp.api.real_estate_backend.dto.VipPurchaseResponse;
import com.devcamp.api.real_estate_backend.dto.VipStatusResponse;
import com.devcamp.api.real_estate_backend.model.VipPackage;
import com.devcamp.api.real_estate_backend.model.VipSubscription;
import com.devcamp.api.real_estate_backend.model.WalletTransaction;
import com.devcamp.api.real_estate_backend.repository.VipPackageRepository;
import com.devcamp.api.real_estate_backend.repository.VipSubscriptionRepository;

// Nghiệp vụ VIP.
@Service
public class VipService {

    private static final String STATUS_ACTIVE = "ACTIVE";
    private static final String TYPE_VIP_PURCHASE = "VIP_PURCHASE";

    @Autowired
    private VipPackageRepository vipPackageRepository;

    @Autowired
    private VipSubscriptionRepository vipSubscriptionRepository;

    @Autowired
    private WalletService walletService;

    public List<VipPackageResponse> getActivePackages() {
        return vipPackageRepository
                .findByIsActiveTrueOrderBySortOrderAscIdAsc()
                .stream()
                .map(VipPackageResponse::new)
                .toList();
    }

    public VipStatusResponse getMyVip() {
        Integer employeeId = getCurrentEmployeeId();
        LocalDateTime now = LocalDateTime.now();

        Optional<VipSubscription> active = findActiveSubscription(
                employeeId, now);

        if (active.isEmpty()) {
            return new VipStatusResponse(
                    false,
                    null,
                    null,
                    null,
                    null,
                    null,
                    "Bạn chưa có gói VIP đang hoạt động.");
        }

        VipSubscription subscription = active.get();
        VipPackage vipPackage = vipPackageRepository
                .findById(subscription.getPackageId())
                .orElse(null);

        long remainingDays = Math.max(
                0,
                ChronoUnit.DAYS.between(
                        now.toLocalDate(),
                        subscription.getEndAt().toLocalDate()));

        return new VipStatusResponse(
                true,
                subscription.getPackageId(),
                vipPackage == null
                        ? null
                        : vipPackage.getName(),
                subscription.getStartAt(),
                subscription.getEndAt(),
                remainingDays,
                "Gói VIP đang có hiệu lực.");
    }

    /**
     * Mua hoặc gia hạn gói VIP bằng số dư ví.
     */
    @Transactional
    public VipPurchaseResponse purchase(Integer packageId) {
        if (packageId == null || packageId < 1) {
            throw new IllegalArgumentException(
                    "ID gói VIP không hợp lệ");
        }

        Integer employeeId = getCurrentEmployeeId();
        VipPackage vipPackage = vipPackageRepository
                .findByIdAndIsActiveTrue(packageId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy gói VIP đang bán"));

        LocalDateTime now = LocalDateTime.now();

        String referenceCode = "VIP-"
                + UUID.randomUUID()
                        .toString()
                        .replace("-", "")
                        .substring(0, 12)
                        .toUpperCase();

        // Khóa ví trước khi đọc VIP hiện tại để hai lần mua đồng thời
        // không cùng tính từ một mốc thời gian cũ.
        WalletTransaction transaction = walletService.debit(
                employeeId,
                vipPackage.getPrice(),
                TYPE_VIP_PURCHASE,
                referenceCode,
                "Mua gói " + vipPackage.getName());

        Optional<VipSubscription> active = findActiveSubscription(
                employeeId, now);

        LocalDateTime baseTime = active
                .map(VipSubscription::getEndAt)
                .filter(endAt -> endAt.isAfter(now))
                .orElse(now);
        LocalDateTime endAt = baseTime.plusDays(
                vipPackage.getDurationDays());

        VipSubscription subscription = new VipSubscription();
        subscription.setEmployeeId(employeeId);
        subscription.setPackageId(vipPackage.getId());
        subscription.setStartAt(now);
        subscription.setEndAt(endAt);
        subscription.setStatus(STATUS_ACTIVE);
        subscription.setTransactionId(transaction.getId());
        subscription.setCreatedAt(now);

        VipSubscription saved = vipSubscriptionRepository.save(
                subscription);

        return new VipPurchaseResponse(
                saved.getId(),
                vipPackage.getId(),
                vipPackage.getName(),
                saved.getStartAt(),
                saved.getEndAt(),
                transaction.getBalanceAfter(),
                transaction.getId(),
                "Mua gói VIP thành công.");
    }

    private Optional<VipSubscription> findActiveSubscription(
            Integer employeeId,
            LocalDateTime now) {

        return vipSubscriptionRepository
                .findFirstByEmployeeIdAndStatusAndStartAtLessThanEqualAndEndAtGreaterThanOrderByEndAtDesc(
                        employeeId,
                        STATUS_ACTIVE,
                        now,
                        now);
    }

    private Integer getCurrentEmployeeId() {
        Authentication authentication = SecurityContextHolder
                .getContext()
                .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || !(authentication.getPrincipal() instanceof Integer)) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Vui lòng đăng nhập");
        }

        return (Integer) authentication.getPrincipal();
    }
}
