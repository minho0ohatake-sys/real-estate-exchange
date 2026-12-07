
package com.devcamp.api.real_estate_backend.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.devcamp.api.real_estate_backend.dto.PostQuotaResponse;
import com.devcamp.api.real_estate_backend.model.DailyPostUsage;
import com.devcamp.api.real_estate_backend.model.VipSubscription;
import com.devcamp.api.real_estate_backend.repository.DailyPostUsageRepository;
import com.devcamp.api.real_estate_backend.repository.VipSubscriptionRepository;

// Nghiệp vụ quota đăng tin.
@Service
public class PostQuotaService {

    private static final int DAILY_LIMIT = 2;
    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final String STATUS_ACTIVE = "ACTIVE";

    @Autowired
    private DailyPostUsageRepository dailyPostUsageRepository;

    @Autowired
    private VipSubscriptionRepository vipSubscriptionRepository;

    // Lấy quota đăng tin của tài khoản hiện tại.
    public PostQuotaResponse getQuota() {
        Integer employeeId = getCurrentEmployeeId();

        if (!isCustomer()) {
            return new PostQuotaResponse(
                    null,
                    0,
                    null,
                    true,
                    null,
                    "Tài khoản nhân viên không bị giới hạn đăng tin.");
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDate today = LocalDate.now(VIETNAM_ZONE);
        Optional<VipSubscription> activeVip = findActiveVip(
                employeeId, now);

        int used = getUsedCount(employeeId, today);

        if (activeVip.isPresent()) {
            return new PostQuotaResponse(
                    null,
                    used,
                    null,
                    true,
                    activeVip.get().getEndAt(),
                    "Bạn đang có gói VIP, đăng tin không giới hạn.");
        }

        int remaining = Math.max(0, DAILY_LIMIT - used);

        return new PostQuotaResponse(
                DAILY_LIMIT,
                used,
                remaining,
                false,
                null,
                remaining > 0
                        ? "Bạn còn " + remaining + " lượt đăng tin hôm nay."
                        : "Bạn đã dùng hết lượt đăng tin miễn phí hôm nay.");
    }

    /**
     * Kiểm tra và tăng số bài đã đăng trong ngày.
     * Chỉ áp dụng cho CUSTOMER. VIP được đăng không giới hạn
     * nhưng vẫn được đếm để phục vụ sau khi VIP hết hạn.
     */
    @Transactional
    public void consumePostOrThrow() {
        if (!isCustomer()) {
            return;
        }

        Integer employeeId = getCurrentEmployeeId();
        LocalDateTime now = LocalDateTime.now();
        LocalDate today = LocalDate.now(VIETNAM_ZONE);
        boolean hasVip = findActiveVip(employeeId, now).isPresent();

        dailyPostUsageRepository.insertIfAbsent(employeeId, today);

        if (hasVip) {
            dailyPostUsageRepository.incrementUnlimited(
                    employeeId, today);
            return;
        }

        int updated = dailyPostUsageRepository.incrementIfBelowLimit(
                employeeId, today, DAILY_LIMIT);

        if (updated == 0) {
            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Bạn đã đăng tối đa 2 bài trong ngày. "
                            + "Vui lòng mua gói VIP để đăng không giới hạn.");
        }
    }

    private int getUsedCount(Integer employeeId, LocalDate today) {
        return dailyPostUsageRepository
                .findByEmployeeIdAndUsageDate(employeeId, today)
                .map(DailyPostUsage::getUsedCount)
                .orElse(0);
    }

    private Optional<VipSubscription> findActiveVip(
            Integer employeeId,
            LocalDateTime now) {

        return vipSubscriptionRepository
                .findFirstByEmployeeIdAndStatusAndStartAtLessThanEqualAndEndAtGreaterThanOrderByEndAtDesc(
                        employeeId,
                        STATUS_ACTIVE,
                        now,
                        now);
    }

    private boolean isCustomer() {
        Authentication authentication = SecurityContextHolder
                .getContext()
                .getAuthentication();

        return authentication != null
                && authentication.getAuthorities().stream()
                        .map(authority -> authority.getAuthority())
                        .anyMatch("ROLE_CUSTOMER"::equals);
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
