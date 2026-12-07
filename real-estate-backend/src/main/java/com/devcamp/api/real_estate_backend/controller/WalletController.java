
package com.devcamp.api.real_estate_backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.devcamp.api.real_estate_backend.dto.CreateDepositRequest;
import com.devcamp.api.real_estate_backend.dto.DepositOrderResponse;
import com.devcamp.api.real_estate_backend.dto.WalletResponse;
import com.devcamp.api.real_estate_backend.dto.WalletTransactionResponse;
import com.devcamp.api.real_estate_backend.service.WalletService;

// REST API quản lý ví.
@RestController
@CrossOrigin
@RequestMapping("/api/wallet")
public class WalletController {

    @Autowired
    private WalletService walletService;

    @GetMapping
    public WalletResponse getWallet() {
        return walletService.getWallet();
    }

    @GetMapping("/transactions")
    public Page<WalletTransactionResponse> getTransactions(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return walletService.getTransactions(page, size);
    }

    // Tạo yêu cầu nạp tiền.
    @PostMapping("/deposits")
    public ResponseEntity<DepositOrderResponse> createDeposit(
            @RequestBody(required = false) CreateDepositRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(walletService.createDeposit(request));
    }

    // Xác nhận nạp tiền vào ví.
    @PostMapping("/deposits/{orderCode}/confirm")
    public WalletResponse confirmDeposit(
            @PathVariable String orderCode) {

        return walletService.confirmDeposit(orderCode);
    }

    @PostMapping("/deposits/{orderCode}/cancel")
    public ResponseEntity<Void> cancelDeposit(
            @PathVariable String orderCode) {

        walletService.cancelDeposit(orderCode);
        return ResponseEntity.noContent().build();
    }
}
