
package com.devcamp.api.real_estate_backend.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import com.devcamp.api.real_estate_backend.dto.AdminVipSubscriptionResponse;
import com.devcamp.api.real_estate_backend.dto.AdminWalletResponse;
import com.devcamp.api.real_estate_backend.dto.AdminWalletTransactionResponse;
import com.devcamp.api.real_estate_backend.dto.AdminWalletVipStatsResponse;
import com.devcamp.api.real_estate_backend.dto.VipPackageRequest;
import com.devcamp.api.real_estate_backend.dto.VipPackageResponse;
import com.devcamp.api.real_estate_backend.dto.WalletAdjustRequest;
import com.devcamp.api.real_estate_backend.model.Employee;
import com.devcamp.api.real_estate_backend.model.VipPackage;
import com.devcamp.api.real_estate_backend.model.VipSubscription;
import com.devcamp.api.real_estate_backend.model.Wallet;
import com.devcamp.api.real_estate_backend.model.WalletTransaction;
import com.devcamp.api.real_estate_backend.repository.EmployeeRepository;
import com.devcamp.api.real_estate_backend.repository.VipPackageRepository;
import com.devcamp.api.real_estate_backend.repository.VipSubscriptionRepository;
import com.devcamp.api.real_estate_backend.repository.WalletRepository;
import com.devcamp.api.real_estate_backend.repository.WalletTransactionRepository;

// Nghiệp vụ ví và VIP.
@Service
public class AdminWalletVipService {

    private static final String TYPE_ADMIN_ADJUST = "ADMIN_ADJUST";
    private static final String TYPE_DEPOSIT = "DEPOSIT";
    private static final String TYPE_VIP_PURCHASE = "VIP_PURCHASE";
    private static final String STATUS_ACTIVE = "ACTIVE";
    private static final String STATUS_CANCELLED = "CANCELLED";

    @Autowired
    private WalletRepository walletRepository;

    @Autowired
    private WalletTransactionRepository walletTransactionRepository;

    @Autowired
    private VipPackageRepository vipPackageRepository;

    @Autowired
    private VipSubscriptionRepository vipSubscriptionRepository;

    @Autowired
    private EmployeeRepository employeeRepository;

    // Lấy số liệu thống kê tổng quan.
    public AdminWalletVipStatsResponse getStats() {
        long totalBalance = valueOrZero(walletRepository.sumBalance());
        long totalDeposits = valueOrZero(
                walletTransactionRepository.sumAmountByType(TYPE_DEPOSIT));
        long totalVipRevenue = valueOrZero(
                walletTransactionRepository.sumAmountByType(TYPE_VIP_PURCHASE));

        return new AdminWalletVipStatsResponse(
                totalBalance,
                totalDeposits,
                totalVipRevenue,
                vipSubscriptionRepository.countActive(
                        LocalDateTime.now()),
                walletRepository.count(),
                vipPackageRepository.count());
    }

    // ---------------------------------------------------------------------
    // Gói VIP
    // ---------------------------------------------------------------------

    public Page<VipPackageResponse> getPackages(int page, int size) {
        validatePagination(page, size);

        return vipPackageRepository.findAll(
                PageRequest.of(
                        page,
                        size,
                        Sort.by("sortOrder").ascending()
                                .and(Sort.by("id").ascending())))
                .map(VipPackageResponse::new);
    }

    // Tạo gói VIP.
    @Transactional
    public VipPackageResponse createPackage(VipPackageRequest request) {
        validatePackage(request, null);

        VipPackage vipPackage = new VipPackage();
        applyPackageRequest(vipPackage, request);
        vipPackage.setCreatedAt(LocalDateTime.now());
        vipPackage.setUpdatedAt(LocalDateTime.now());

        return new VipPackageResponse(
                vipPackageRepository.save(vipPackage));
    }

    // Cập nhật gói VIP.
    @Transactional
    public VipPackageResponse updatePackage(
            Integer id,
            VipPackageRequest request) {

        VipPackage vipPackage = getPackageOrThrow(id);
        validatePackage(request, id);
        applyPackageRequest(vipPackage, request);
        vipPackage.setUpdatedAt(LocalDateTime.now());

        return new VipPackageResponse(
                vipPackageRepository.save(vipPackage));
    }

    // Xóa gói VIP.
    @Transactional
    public void deletePackage(Integer id) {
        VipPackage vipPackage = getPackageOrThrow(id);

        if (vipSubscriptionRepository.existsByPackageId(id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Không thể xóa gói VIP vì đã có người mua. "
                            + "Hãy tạm ẩn gói thay vì xóa.");
        }

        vipPackageRepository.delete(vipPackage);
    }

    // ---------------------------------------------------------------------
    // Ví và giao dịch
    // ---------------------------------------------------------------------

    public Page<AdminWalletResponse> getWallets(
            int page, int size, String keyword) {

        validatePagination(page, size);

        PageRequest pageable = PageRequest.of(
                page,
                size,
                Sort.by("employeeId").ascending());

        Page<Wallet> wallets = StringUtils.hasText(keyword)
                ? walletRepository.searchWallets(keyword.trim(), pageable)
                : walletRepository.findAll(pageable);

        Map<Integer, Employee> employeeMap = getEmployeeMap(
                wallets.getContent().stream()
                        .map(Wallet::getEmployeeId)
                        .toList());

        return wallets.map(wallet -> toWalletResponse(
                wallet, employeeMap.get(wallet.getEmployeeId())));
    }

    // Điều chỉnh số dư ví của người dùng.
    @Transactional
    public AdminWalletResponse adjustWallet(
            Integer employeeId,
            WalletAdjustRequest request) {

        if (employeeId == null || employeeId < 1) {
            throw new IllegalArgumentException(
                    "ID tài khoản không hợp lệ");
        }

        if (request == null || request.getAmount() == null) {
            throw new IllegalArgumentException(
                    "Vui lòng nhập số tiền cần điều chỉnh");
        }

        if (request.getAmount() == 0) {
            throw new IllegalArgumentException(
                    "Số tiền điều chỉnh phải khác 0");
        }

        if (!StringUtils.hasText(request.getReason())) {
            throw new IllegalArgumentException(
                    "Vui lòng nhập lý do điều chỉnh");
        }

        String reason = request.getReason().trim();

        if (reason.length() > 500) {
            throw new IllegalArgumentException(
                    "Lý do điều chỉnh không được vượt quá 500 ký tự");
        }

        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy tài khoản"));

        Wallet wallet = walletRepository.findForUpdate(employeeId)
                .orElseGet(() -> walletRepository.save(
                        new Wallet(employeeId, 0L)));

        long balanceBefore = wallet.getBalance() == null
                ? 0L
                : wallet.getBalance();
        long balanceAfter = balanceBefore + request.getAmount();

        if (balanceAfter < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Số dư ví không đủ để trừ số tiền này");
        }

        wallet.setBalance(balanceAfter);
        wallet.setUpdatedAt(LocalDateTime.now());
        Wallet savedWallet = walletRepository.save(wallet);

        WalletTransaction transaction = new WalletTransaction();
        transaction.setEmployeeId(employeeId);
        transaction.setType(TYPE_ADMIN_ADJUST);
        transaction.setAmount(request.getAmount());
        transaction.setBalanceBefore(balanceBefore);
        transaction.setBalanceAfter(balanceAfter);
        transaction.setStatus("SUCCESS");
        transaction.setReferenceCode(generateReference("ADJ"));
        transaction.setDescription(reason);
        transaction.setCreatedAt(LocalDateTime.now());
        walletTransactionRepository.save(transaction);

        return toWalletResponse(savedWallet, employee);
    }

    public Page<AdminWalletTransactionResponse> getTransactions(
            int page, int size, String keyword) {

        validatePagination(page, size);

        PageRequest pageable = PageRequest.of(
                page,
                size,
                Sort.by("id").descending());

        Page<WalletTransaction> transactions = StringUtils.hasText(keyword)
                ? walletTransactionRepository.searchTransactions(
                        keyword.trim(), pageable)
                : walletTransactionRepository.findAll(pageable);

        Map<Integer, Employee> employeeMap = getEmployeeMap(
                transactions.getContent().stream()
                        .map(WalletTransaction::getEmployeeId)
                        .toList());

        return transactions.map(transaction -> toTransactionResponse(
                transaction,
                employeeMap.get(transaction.getEmployeeId())));
    }

    // ---------------------------------------------------------------------
    // VIP đã bán
    // ---------------------------------------------------------------------

    public Page<AdminVipSubscriptionResponse> getSubscriptions(
            int page, int size, String keyword) {

        validatePagination(page, size);

        PageRequest pageable = PageRequest.of(
                page,
                size,
                Sort.by("id").descending());

        Page<VipSubscription> subscriptions = StringUtils.hasText(keyword)
                ? vipSubscriptionRepository.searchSubscriptions(
                        keyword.trim(), pageable)
                : vipSubscriptionRepository.findAll(pageable);

        Map<Integer, Employee> employeeMap = getEmployeeMap(
                subscriptions.getContent().stream()
                        .map(VipSubscription::getEmployeeId)
                        .toList());

        Map<Integer, VipPackage> packageMap = vipPackageRepository
                .findAllById(
                        subscriptions.getContent().stream()
                                .map(VipSubscription::getPackageId)
                                .distinct()
                                .toList())
                .stream()
                .collect(Collectors.toMap(
                        VipPackage::getId,
                        Function.identity()));

        return subscriptions.map(subscription ->
                toSubscriptionResponse(
                        subscription,
                        employeeMap.get(subscription.getEmployeeId()),
                        packageMap.get(subscription.getPackageId())));
    }

    @Transactional
    public AdminVipSubscriptionResponse cancelSubscription(Integer id) {
        VipSubscription subscription = vipSubscriptionRepository
                .findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy gói VIP đã mua"));

        if (!STATUS_CANCELLED.equals(subscription.getStatus())) {
            subscription.setStatus(STATUS_CANCELLED);
            vipSubscriptionRepository.save(subscription);
        }

        Employee employee = employeeRepository
                .findById(subscription.getEmployeeId())
                .orElse(null);
        VipPackage vipPackage = vipPackageRepository
                .findById(subscription.getPackageId())
                .orElse(null);

        return toSubscriptionResponse(
                subscription, employee, vipPackage);
    }

    // ---------------------------------------------------------------------
    // Helper
    // ---------------------------------------------------------------------

    private void validatePackage(
            VipPackageRequest request,
            Integer editingId) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Dữ liệu gói VIP không được để trống");
        }

        if (!StringUtils.hasText(request.getCode())) {
            throw new IllegalArgumentException(
                    "Mã gói VIP không được để trống");
        }

        String code = request.getCode().trim();

        if (code.length() > 30) {
            throw new IllegalArgumentException(
                    "Mã gói VIP không được vượt quá 30 ký tự");
        }

        if (editingId == null) {
            if (vipPackageRepository.findByCode(code).isPresent()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Mã gói VIP đã tồn tại");
            }
        } else if (vipPackageRepository.existsByCodeAndIdNot(
                code, editingId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Mã gói VIP đã tồn tại");
        }

        if (!StringUtils.hasText(request.getName())) {
            throw new IllegalArgumentException(
                    "Tên gói VIP không được để trống");
        }

        if (request.getName().trim().length() > 100) {
            throw new IllegalArgumentException(
                    "Tên gói VIP không được vượt quá 100 ký tự");
        }

        if (request.getDurationDays() == null
                || request.getDurationDays() < 1) {
            throw new IllegalArgumentException(
                    "Thời hạn gói VIP phải lớn hơn 0 ngày");
        }

        if (request.getPrice() == null || request.getPrice() <= 0) {
            throw new IllegalArgumentException(
                    "Giá gói VIP phải lớn hơn 0");
        }

        if (request.getDescription() != null
                && request.getDescription().trim().length() > 1000) {
            throw new IllegalArgumentException(
                    "Mô tả gói VIP không được vượt quá 1000 ký tự");
        }
    }

    private void applyPackageRequest(
            VipPackage vipPackage,
            VipPackageRequest request) {

        vipPackage.setCode(request.getCode().trim());
        vipPackage.setName(request.getName().trim());
        vipPackage.setDurationDays(request.getDurationDays());
        vipPackage.setPrice(request.getPrice());
        vipPackage.setDescription(trimOrNull(request.getDescription()));
        vipPackage.setIsActive(request.getIsActive() == null
                ? true
                : request.getIsActive());
        vipPackage.setSortOrder(request.getSortOrder() == null
                ? 0
                : request.getSortOrder());
    }

    private VipPackage getPackageOrThrow(Integer id) {
        if (id == null || id < 1) {
            throw new IllegalArgumentException(
                    "ID gói VIP không hợp lệ");
        }

        return vipPackageRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy gói VIP"));
    }

    private AdminWalletResponse toWalletResponse(
            Wallet wallet,
            Employee employee) {

        AdminWalletResponse response = new AdminWalletResponse();
        response.setEmployeeId(wallet.getEmployeeId());
        response.setBalance(wallet.getBalance());
        response.setUpdatedAt(wallet.getUpdatedAt());

        if (employee != null) {
            response.setUsername(employee.getUsername());
            response.setFullName(getFullName(employee));
            response.setEmail(employee.getEmail());
        }

        return response;
    }

    private AdminWalletTransactionResponse toTransactionResponse(
            WalletTransaction transaction,
            Employee employee) {

        AdminWalletTransactionResponse response =
                new AdminWalletTransactionResponse();
        response.setId(transaction.getId());
        response.setEmployeeId(transaction.getEmployeeId());
        response.setType(transaction.getType());
        response.setAmount(transaction.getAmount());
        response.setBalanceBefore(transaction.getBalanceBefore());
        response.setBalanceAfter(transaction.getBalanceAfter());
        response.setStatus(transaction.getStatus());
        response.setReferenceCode(transaction.getReferenceCode());
        response.setDescription(transaction.getDescription());
        response.setCreatedAt(transaction.getCreatedAt());

        if (employee != null) {
            response.setUsername(employee.getUsername());
            response.setFullName(getFullName(employee));
        }

        return response;
    }

    private AdminVipSubscriptionResponse toSubscriptionResponse(
            VipSubscription subscription,
            Employee employee,
            VipPackage vipPackage) {

        AdminVipSubscriptionResponse response =
                new AdminVipSubscriptionResponse();
        response.setId(subscription.getId());
        response.setEmployeeId(subscription.getEmployeeId());
        response.setPackageId(subscription.getPackageId());
        response.setStartAt(subscription.getStartAt());
        response.setEndAt(subscription.getEndAt());
        response.setStatus(subscription.getStatus());
        response.setTransactionId(subscription.getTransactionId());
        response.setCreatedAt(subscription.getCreatedAt());

        if (employee != null) {
            response.setUsername(employee.getUsername());
            response.setFullName(getFullName(employee));
        }

        if (vipPackage != null) {
            response.setPackageName(vipPackage.getName());
        }

        return response;
    }

    private Map<Integer, Employee> getEmployeeMap(
            List<Integer> employeeIds) {

        return employeeRepository.findAllById(employeeIds)
                .stream()
                .collect(Collectors.toMap(
                        Employee::getEmployeeID,
                        Function.identity()));
    }

    private String getFullName(Employee employee) {
        String fullName = ((employee.getLastName() == null
                ? ""
                : employee.getLastName()) + " "
                + (employee.getFirstName() == null
                        ? ""
                        : employee.getFirstName())).trim();

        return fullName.isEmpty()
                ? employee.getUsername()
                : fullName;
    }

    private String generateReference(String prefix) {
        return prefix + "-"
                + UUID.randomUUID()
                        .toString()
                        .replace("-", "")
                        .substring(0, 12)
                        .toUpperCase();
    }

    private long valueOrZero(Long value) {
        return value == null ? 0L : value;
    }

    private String trimOrNull(String value) {
        if (value == null) {
            return null;
        }

        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private void validatePagination(int page, int size) {
        if (page < 0) {
            throw new IllegalArgumentException(
                    "Page phải lớn hơn hoặc bằng 0");
        }

        if (size < 1 || size > 100) {
            throw new IllegalArgumentException(
                    "Size phải nằm trong khoảng 1 đến 100");
        }
    }
}
