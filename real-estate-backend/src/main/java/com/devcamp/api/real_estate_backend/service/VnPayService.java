
package com.devcamp.api.real_estate_backend.service;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.devcamp.api.real_estate_backend.dto.VnPayCallbackResult;
import com.devcamp.api.real_estate_backend.dto.VnPayDepositRequest;
import com.devcamp.api.real_estate_backend.dto.VnPayDepositResponse;
import com.devcamp.api.real_estate_backend.model.PaymentOrder;
import com.devcamp.api.real_estate_backend.repository.PaymentOrderRepository;

import jakarta.servlet.http.HttpServletRequest;

// Nghiệp vụ VNPay.
@Service
public class VnPayService {

    private static final long MIN_DEPOSIT = 10_000L;
    private static final long MAX_DEPOSIT = 50_000_000L;
    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter VNPAY_DATE_FORMAT =
            DateTimeFormatter.ofPattern("yyyyMMddHHmmss");

    @Value("${vnpay.pay-url}")
    private String payUrl;

    @Value("${vnpay.tmn-code}")
    private String tmnCode;

    @Value("${vnpay.hash-secret}")
    private String hashSecret;

    @Value("${vnpay.return-url}")
    private String returnUrl;

    @Value("${vnpay.frontend-result-url}")
    private String frontendResultUrl;

    @Value("${vnpay.expire-minutes:15}")
    private long expireMinutes;

    @Autowired
    private PaymentOrderRepository paymentOrderRepository;

    @Autowired
    private WalletService walletService;

    /**
     * Tạo đơn nạp tiền VNPay và trả về URL thanh toán sandbox.
     */
    @Transactional
    public VnPayDepositResponse createDeposit(
            VnPayDepositRequest request,
            HttpServletRequest httpRequest) {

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

        if (tmnCode == null || tmnCode.isBlank()
                || hashSecret == null || hashSecret.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Chưa cấu hình VNPAY_TMN_CODE và VNPAY_HASH_SECRET");
        }

        Integer employeeId = getCurrentEmployeeId();
        walletService.ensureWallet(employeeId);

        PaymentOrder order = new PaymentOrder();
        order.setOrderCode(generateOrderCode());
        order.setEmployeeId(employeeId);
        order.setAmount(amount);
        order.setProvider("VNPAY");
        order.setStatus("PENDING");
        order.setCreatedAt(LocalDateTime.now());
        order.setUpdatedAt(LocalDateTime.now());

        PaymentOrder saved = paymentOrderRepository.save(order);
        String paymentUrl = buildPaymentUrl(
                saved,
                request.getBankCode(),
                httpRequest);

        saved.setPayUrl(paymentUrl);
        paymentOrderRepository.save(saved);

        return new VnPayDepositResponse(
                saved,
                paymentUrl,
                "Đơn nạp tiền VNPay đã được tạo.");
    }

    /**
     * Xử lý Return URL và IPN của VNPay.
     * Trả về mã RspCode/RspMessage theo chuẩn IPN.
     */
    @Transactional
    public VnPayCallbackResult processCallback(
            Map<String, String> params) {

        String secureHash = params.get("vnp_SecureHash");

        if (secureHash == null
                || !isValidSignature(params, secureHash)) {
            return new VnPayCallbackResult(
                    false,
                    null,
                    "FAILED",
                    "Chữ ký VNPay không hợp lệ.",
                    "97",
                    "Invalid checksum");
        }

        String orderCode = params.get("vnp_TxnRef");

        if (orderCode == null || orderCode.isBlank()) {
            return new VnPayCallbackResult(
                    false,
                    null,
                    "FAILED",
                    "Không tìm thấy mã đơn VNPay.",
                    "01",
                    "Order not found");
        }

        PaymentOrder order = paymentOrderRepository
                .findForUpdateByOrderCode(orderCode)
                .orElse(null);

        if (order == null) {
            return new VnPayCallbackResult(
                    false,
                    orderCode,
                    "FAILED",
                    "Không tìm thấy đơn nạp tiền.",
                    "01",
                    "Order not found");
        }

        Long callbackAmount = parseAmount(params.get("vnp_Amount"));

        if (callbackAmount == null
                || callbackAmount.longValue()
                        != order.getAmount().longValue()) {
            return new VnPayCallbackResult(
                    false,
                    orderCode,
                    "FAILED",
                    "Số tiền thanh toán không khớp.",
                    "04",
                    "Invalid amount");
        }

        String responseCode = params.get("vnp_ResponseCode");
        String transactionStatus = params.get("vnp_TransactionStatus");
        String transactionNo = params.get("vnp_TransactionNo");
        String bankCode = params.get("vnp_BankCode");

        boolean paid = "00".equals(responseCode)
                && "00".equals(transactionStatus);

        if ("SUCCESS".equals(order.getStatus())) {
            return new VnPayCallbackResult(
                    true,
                    orderCode,
                    "SUCCESS",
                    "Đơn nạp tiền đã được xác nhận trước đó.",
                    "02",
                    "Order already confirmed");
        }

        if (paid) {
            walletService.confirmExternalDeposit(
                    order,
                    transactionNo,
                    responseCode,
                    bankCode);

            return new VnPayCallbackResult(
                    true,
                    orderCode,
                    "SUCCESS",
                    "Nạp tiền qua VNPay thành công.",
                    "00",
                    "Confirm Success");
        }

        String status = "24".equals(responseCode)
                ? "CANCELLED"
                : "FAILED";

        order.setStatus(status);
        order.setProviderResponseCode(responseCode);
        order.setProviderTransactionId(transactionNo);
        order.setBankCode(bankCode);
        order.setUpdatedAt(LocalDateTime.now());
        paymentOrderRepository.save(order);

        return new VnPayCallbackResult(
                false,
                orderCode,
                status,
                "Giao dịch VNPay không thành công hoặc đã bị hủy.",
                "00",
                "Confirm Success");
    }

    public String getFrontendResultUrl() {
        return frontendResultUrl;
    }

    private String buildPaymentUrl(
            PaymentOrder order,
            String bankCode,
            HttpServletRequest request) {

        LocalDateTime now = LocalDateTime.now(VIETNAM_ZONE);
        LocalDateTime expireAt = now.plusMinutes(expireMinutes);

        Map<String, String> params = new HashMap<>();
        params.put("vnp_Version", "2.1.0");
        params.put("vnp_Command", "pay");
        params.put("vnp_TmnCode", tmnCode);
        params.put("vnp_Amount", String.valueOf(order.getAmount() * 100));
        params.put("vnp_CurrCode", "VND");
        params.put("vnp_TxnRef", order.getOrderCode());
        params.put(
                "vnp_OrderInfo",
                "Nap tien vao vi Real Estate Exchange");
        params.put("vnp_OrderType", "other");
        params.put("vnp_Locale", "vn");
        params.put("vnp_ReturnUrl", returnUrl);
        params.put("vnp_IpAddr", getClientIp(request));
        params.put("vnp_CreateDate", now.format(VNPAY_DATE_FORMAT));
        params.put(
                "vnp_ExpireDate",
                expireAt.format(VNPAY_DATE_FORMAT));

        if (bankCode != null && !bankCode.isBlank()) {
            params.put("vnp_BankCode", bankCode.trim());
        }

        String hashData = buildHashData(params);
        String secureHash = hmacSHA512(hashSecret, hashData);
        String query = buildQuery(params);

        return payUrl + "?" + query + "&vnp_SecureHash=" + secureHash;
    }

    private boolean isValidSignature(
            Map<String, String> params,
            String secureHash) {

        Map<String, String> copy = new TreeMap<>(params);
        copy.remove("vnp_SecureHash");
        copy.remove("vnp_SecureHashType");

        String hashData = buildHashData(copy);
        String expected = hmacSHA512(hashSecret, hashData);

        return expected.equalsIgnoreCase(secureHash);
    }

    private String buildHashData(Map<String, String> params) {
        StringBuilder builder = new StringBuilder();

        new TreeMap<>(params).forEach((key, value) -> {
            if (value != null && !value.isEmpty()) {
                if (builder.length() > 0) {
                    builder.append('&');
                }

                builder.append(key)
                        .append('=')
                        .append(urlEncode(value));
            }
        });

        return builder.toString();
    }

    private String buildQuery(Map<String, String> params) {
        StringBuilder builder = new StringBuilder();

        new TreeMap<>(params).forEach((key, value) -> {
            if (value != null && !value.isEmpty()) {
                if (builder.length() > 0) {
                    builder.append('&');
                }

                builder.append(urlEncode(key))
                        .append('=')
                        .append(urlEncode(value));
            }
        });

        return builder.toString();
    }

    private Long parseAmount(String value) {
        if (value == null) {
            return null;
        }

        try {
            long minorUnit = Long.parseLong(value);
            return minorUnit / 100;
        } catch (NumberFormatException exception) {
            return null;
        }
    }

    private String getClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");

        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }

        String remoteAddress = request.getRemoteAddr();

        if (remoteAddress == null || remoteAddress.isBlank()) {
            return "127.0.0.1";
        }

        if ("0:0:0:0:0:0:0:1".equals(remoteAddress)
                || "::1".equals(remoteAddress)) {
            return "127.0.0.1";
        }

        return remoteAddress;
    }

    private String urlEncode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    private String hmacSHA512(String key, String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA512");
            SecretKeySpec secretKey = new SecretKeySpec(
                    key.getBytes(StandardCharsets.UTF_8),
                    "HmacSHA512");
            mac.init(secretKey);

            byte[] bytes = mac.doFinal(
                    data.getBytes(StandardCharsets.UTF_8));

            return HexFormat.of().formatHex(bytes);
        } catch (Exception exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Không thể tạo chữ ký VNPay");
        }
    }

    private String generateOrderCode() {
        String orderCode;

        do {
            orderCode = "VNP-"
                    + UUID.randomUUID()
                            .toString()
                            .replace("-", "")
                            .substring(0, 12)
                            .toUpperCase();
        } while (paymentOrderRepository.existsByOrderCode(orderCode));

        return orderCode;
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
