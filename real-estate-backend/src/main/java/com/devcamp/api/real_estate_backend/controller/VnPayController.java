
package com.devcamp.api.real_estate_backend.controller;

import java.net.URI;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.UriComponentsBuilder;

import com.devcamp.api.real_estate_backend.dto.VnPayCallbackResult;
import com.devcamp.api.real_estate_backend.dto.VnPayDepositRequest;
import com.devcamp.api.real_estate_backend.dto.VnPayDepositResponse;
import com.devcamp.api.real_estate_backend.service.VnPayService;

import jakarta.servlet.http.HttpServletRequest;

// REST API quản lý VNPay.
@RestController
@CrossOrigin
@RequestMapping("/api/wallet/vnpay")
public class VnPayController {

    @Autowired
    private VnPayService vnPayService;

    /**
     * Tạo đơn nạp tiền và trả URL thanh toán VNPay sandbox.
     */
    @PostMapping("/deposits")
    public ResponseEntity<VnPayDepositResponse> createDeposit(
            @RequestBody(required = false) VnPayDepositRequest request,
            HttpServletRequest httpRequest) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(vnPayService.createDeposit(
                        request, httpRequest));
    }

    /**
     * VNPay redirect trình duyệt về đây sau khi thanh toán.
     * Backend xử lý kết quả rồi chuyển tiếp về trang kết quả frontend.
     */
    @GetMapping("/return")
    public ResponseEntity<Void> handleReturn(
            @RequestParam Map<String, String> params) {

        VnPayCallbackResult result = vnPayService.processCallback(params);

        String target = UriComponentsBuilder
                .fromUriString(vnPayService.getFrontendResultUrl())
                .queryParam(
                        "orderCode",
                        result.getOrderCode() == null
                                ? ""
                                : result.getOrderCode())
                .queryParam("status", result.getStatus())
                .queryParam("message", result.getMessage())
                .build()
                .encode()
                .toUriString();

        return ResponseEntity.status(HttpStatus.FOUND)
                .location(URI.create(target))
                .build();
    }

    /**
     * IPN dành cho VNPay gọi trực tiếp từ server.
     * Cần cấu hình URL công khai trong merchant portal.
     */
    @GetMapping("/ipn")
    public Map<String, String> handleIpn(
            @RequestParam Map<String, String> params) {

        VnPayCallbackResult result = vnPayService.processCallback(params);

        return Map.of(
                "RspCode", result.getRspCode(),
                "Message", result.getRspMessage());
    }
}
