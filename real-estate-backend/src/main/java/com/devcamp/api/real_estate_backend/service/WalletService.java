
package com.devcamp.api.real_estate_backend.service;

import java.time.LocalDateTime;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.devcamp.api.real_estate_backend.dto.CreateDepositRequest;
import com.devcamp.api.real_estate_backend.dto.DepositOrderResponse;
import com.devcamp.api.real_estate_backend.dto.WalletResponse;
import com.devcamp.api.real_estate_backend.dto.WalletTransactionResponse;
import com.devcamp.api.real_estate_backend.model.PaymentOrder;
import com.devcamp.api.real_estate_backend.model.Wallet;
import com.devcamp.api.real_estate_backend.model.WalletTransaction;
import com.devcamp.api.real_estate_backend.repository.PaymentOrderRepository;
import com.devcamp.api.real_estate_backend.repository.WalletRepository;
import com.devcamp.api.real_estate_backend.repository.WalletTransactionRepository;

@Service
public class WalletService {

    private static final long MIN_DEPOSIT = 10_000L;
    private static final long MAX_DEPOSIT = 50_000_000L;

    private static final String STATUS_PENDING = "PENDING";
    private static final String STATUS_SUCCESS = "SUCCESS";
    private static final String STATUS_CANCELLED = "CANCELLED";

    private static final String TYPE_DEPOSIT = "DEPOSIT";
    private static final String PROVIDER_MOCK = "MOCK";

    @Autowired
    private WalletRepository walletRepository;

    @Autowired
    private WalletTransactionRepository walletTransactionRepository;

    @Autowired
    private PaymentOrderRepository paymentOrderRepository;

    /**
     * Tạo ví nếu tài khoản chưa có.
     */
    @Transactional
    public void ensureWallet(Integer employeeId) {
        if (employeeId == null || employeeId < 1) {
            throw new IllegalArgumentException(
                    "ID tài khoản không hợp lệ");
        }

        if (walletRepository.existsById(employeeId)) {
            return;
        }

        walletRepository.save(new Wallet(employeeId, 0L));
    }

    public WalletResponse getWallet() {
        Integer employeeId = getCurrentEmployeeId();
        ensureWallet(employeeId);

        Wallet wallet = walletRepository.findById(employeeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy ví của tài khoản"));

        return toResponse(wallet);
    }

    public Page<WalletTransactionResponse> getTransactions(
            int page, int size) {

        validatePagination(page, size);

        Integer employeeId = getCurrentEmployeeId();
        ensureWallet(employeeId);

        return walletTransactionRepository
                .findByEmployeeIdOrderByIdDesc(
                        employeeId,
                        PageRequest.of(
                                page,
                                size,
                                Sort.by("id").descending()))
                .map(WalletTransactionResponse::new);
    }

    /**
     * Trừ tiền ví cho một giao dịch mua (ví dụ mua gói VIP).
     * Trả về transaction vừa tạo để lấy số dư sau và mã giao dịch.
     */
    @Transactional
    public WalletTransaction debit(
            Integer employeeId,
            long amount,
            String type,
            String referenceCode,
            String description) {

        if (employeeId == null || employeeId < 1) {
            throw new IllegalArgumentException(
                    "ID tài khoản không hợp lệ");
        }

        if (amount <= 0) {
            throw new IllegalArgumentException(
                    "Số tiền giao dịch phải lớn hơn 0");
        }

        ensureWallet(employeeId);

        Wallet wallet = walletRepository.findForUpdate(employeeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy ví của tài khoản"));

        long balanceBefore = wallet.getBalance() == null
                ? 0L
                : wallet.getBalance();

        if (balanceBefore < amount) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Số dư ví không đủ. Vui lòng nạp thêm tiền.");
        }

        long balanceAfter = balanceBefore - amount;

        wallet.setBalance(balanceAfter);
        wallet.setUpdatedAt(LocalDateTime.now());
        walletRepository.save(wallet);

        WalletTransaction transaction = new WalletTransaction();
        transaction.setEmployeeId(employeeId);
        transaction.setType(type);
        transaction.setAmount(amount);
        transaction.setBalanceBefore(balanceBefore);
        transaction.setBalanceAfter(balanceAfter);
        transaction.setStatus(STATUS_SUCCESS);
        transaction.setReferenceCode(referenceCode);
        transaction.setDescription(description);
        transaction.setCreatedAt(LocalDateTime.now());

        return walletTransactionRepository.save(transaction);
    }

    /**
     * Tạo đơn nạp tiền demo ở trạng thái PENDING.
     */
    @Transactional
    public DepositOrderResponse createDeposit(
            CreateDepositRequest request) {

        if (request == null || request.getAmount() == null) {
            throw new IllegalArgumentException(
                    "Vui lòng nhập số tiền cần nạp");
        }

        long amount = request.getAmount();

        if (amount < MIN_DEPOSIT) {
            throw new IllegalArgumentException(
                    "Số tiền nạp tối thiểu là 10.000 VNĐ");
        }

        if (amount > MAX_DEPOSIT) {
            throw new IllegalArgumentException(
                    "Số tiền nạp tối đa là 50.000.000 VNĐ mỗi lần");
        }

        Integer employeeId = getCurrentEmployeeId();
        ensureWallet(employeeId);

        PaymentOrder order = new PaymentOrder();
        order.setOrderCode(generateOrderCode());
        order.setEmployeeId(employeeId);
        order.setAmount(amount);
        order.setProvider(PROVIDER_MOCK);
        order.setStatus(STATUS_PENDING);
        order.setCreatedAt(LocalDateTime.now());

        PaymentOrder saved = paymentOrderRepository.save(order);

        return new DepositOrderResponse(
                saved,
                "Đơn nạp tiền đã được tạo. Xác nhận để cộng tiền vào ví demo.");
    }

    /**
     * Xác nhận đơn nạp tiền demo và cộng tiền vào ví.
     * Gọi lại nhiều lần với cùng mã đơn sẽ không cộng tiền lần hai.
     */
    @Transactional
    public WalletResponse confirmDeposit(String orderCode) {
        Integer employeeId = getCurrentEmployeeId();

        if (orderCode == null || orderCode.isBlank()) {
            throw new IllegalArgumentException(
                    "Mã đơn nạp tiền không hợp lệ");
        }

        PaymentOrder order = paymentOrderRepository
                .findForUpdateByOrderCodeAndEmployeeId(
                        orderCode.trim(), employeeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy đơn nạp tiền"));

        // Gọi lại sau khi đã thành công: trả về số dư hiện tại.
        if (STATUS_SUCCESS.equals(order.getStatus())) {
            Wallet currentWallet = walletRepository
                    .findById(employeeId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Không tìm thấy ví của tài khoản"));

            return toResponse(currentWallet);
        }

        if (!STATUS_PENDING.equals(order.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Đơn nạp tiền không ở trạng thái chờ xử lý");
        }

        Wallet wallet = walletRepository.findForUpdate(employeeId)
                .orElseGet(() -> walletRepository.save(
                        new Wallet(employeeId, 0L)));

        long balanceBefore = wallet.getBalance() == null
                ? 0L
                : wallet.getBalance();
        long balanceAfter = balanceBefore + order.getAmount();

        if (balanceAfter < balanceBefore) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Số dư ví vượt quá giới hạn cho phép");
        }

        wallet.setBalance(balanceAfter);
        wallet.setUpdatedAt(LocalDateTime.now());
        Wallet savedWallet = walletRepository.save(wallet);

        WalletTransaction transaction = new WalletTransaction();
        transaction.setEmployeeId(employeeId);
        transaction.setType(TYPE_DEPOSIT);
        transaction.setAmount(order.getAmount());
        transaction.setBalanceBefore(balanceBefore);
        transaction.setBalanceAfter(balanceAfter);
        transaction.setStatus(STATUS_SUCCESS);
        transaction.setReferenceCode(order.getOrderCode());
        transaction.setPaymentOrderId(order.getId());
        transaction.setDescription("Nạp tiền demo vào ví");
        transaction.setCreatedAt(LocalDateTime.now());
        walletTransactionRepository.save(transaction);

        order.setStatus(STATUS_SUCCESS);
        order.setPaidAt(LocalDateTime.now());
        order.setProviderTransactionId("MOCK-" + order.getOrderCode());
        paymentOrderRepository.save(order);

        return toResponse(savedWallet);
    }

    /**
     * Cộng tiền cho đơn nạp từ cổng thanh toán bên ngoài (VNPay).
     * Đơn đã được khóa bởi tầng gọi.
     */
    @Transactional
    public WalletResponse confirmExternalDeposit(
            PaymentOrder order,
            String providerTransactionId,
            String providerResponseCode,
            String bankCode) {

        if (order == null) {
            throw new IllegalArgumentException(
                    "Đơn nạp tiền không hợp lệ");
        }

        Integer employeeId = order.getEmployeeId();
        ensureWallet(employeeId);

        Wallet wallet = walletRepository.findForUpdate(employeeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy ví của tài khoản"));

        if (STATUS_SUCCESS.equals(order.getStatus())) {
            return toResponse(wallet);
        }

        long balanceBefore = wallet.getBalance() == null
                ? 0L
                : wallet.getBalance();
        long balanceAfter = balanceBefore + order.getAmount();

        if (balanceAfter < balanceBefore) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Số dư ví vượt quá giới hạn cho phép");
        }

        wallet.setBalance(balanceAfter);
        wallet.setUpdatedAt(LocalDateTime.now());
        Wallet savedWallet = walletRepository.save(wallet);

        WalletTransaction transaction = new WalletTransaction();
        transaction.setEmployeeId(employeeId);
        transaction.setType(TYPE_DEPOSIT);
        transaction.setAmount(order.getAmount());
        transaction.setBalanceBefore(balanceBefore);
        transaction.setBalanceAfter(balanceAfter);
        transaction.setStatus(STATUS_SUCCESS);
        transaction.setReferenceCode(order.getOrderCode());
        transaction.setPaymentOrderId(order.getId());
        transaction.setDescription("Nạp tiền qua VNPay");
        transaction.setCreatedAt(LocalDateTime.now());
        walletTransactionRepository.save(transaction);

        order.setStatus(STATUS_SUCCESS);
        order.setPaidAt(LocalDateTime.now());
        order.setUpdatedAt(LocalDateTime.now());
        order.setProviderTransactionId(providerTransactionId);
        order.setProviderResponseCode(providerResponseCode);
        order.setBankCode(bankCode);
        paymentOrderRepository.save(order);

        return toResponse(savedWallet);
    }

    /**
     * Hủy đơn nạp tiền đang chờ xử lý.
     */
    @Transactional
    public void cancelDeposit(String orderCode) {
        Integer employeeId = getCurrentEmployeeId();

        if (orderCode == null || orderCode.isBlank()) {
            throw new IllegalArgumentException(
                    "Mã đơn nạp tiền không hợp lệ");
        }

        PaymentOrder order = paymentOrderRepository
                .findForUpdateByOrderCodeAndEmployeeId(
                        orderCode.trim(), employeeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy đơn nạp tiền"));

        if (STATUS_SUCCESS.equals(order.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Không thể hủy đơn nạp tiền đã thành công");
        }

        if (STATUS_CANCELLED.equals(order.getStatus())) {
            return;
        }

        order.setStatus(STATUS_CANCELLED);
        paymentOrderRepository.save(order);
    }

    private WalletResponse toResponse(Wallet wallet) {
        return new WalletResponse(
                wallet.getEmployeeId(),
                wallet.getBalance(),
                wallet.getUpdatedAt());
    }

    private String generateOrderCode() {
        String orderCode;

        do {
            orderCode = "DEP-"
                    + UUID.randomUUID()
                            .toString()
                            .replace("-", "")
                            .substring(0, 12)
                            .toUpperCase();
        } while (paymentOrderRepository.existsByOrderCode(orderCode));

        return orderCode;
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
