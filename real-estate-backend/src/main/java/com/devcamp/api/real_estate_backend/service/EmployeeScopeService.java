
package com.devcamp.api.real_estate_backend.service;

import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.devcamp.api.real_estate_backend.model.Employee;
import com.devcamp.api.real_estate_backend.repository.EmployeeRepository;

/**
 * Xác định phạm vi dữ liệu mà HomeSeller được phép xem.
 *
 * HomeSeller xem được:
 * - Tin của chính mình.
 * - Tin của toàn bộ khách hàng (UserLevel khác 1 và 2).
 * - Tin của nhân viên trực thuộc (ReportsTo = mã HomeSeller).
 */
@Service
public class EmployeeScopeService {

    @Autowired
    private EmployeeRepository employeeRepository;

    // Lấy danh sách khách hàng thuộc phạm vi HomeSeller.
    public List<Integer> getSellerScopeIds(Integer sellerId) {
        List<Integer> ids = new ArrayList<>();
        ids.add(sellerId);

        for (Employee employee : employeeRepository.findAll()) {
            if (isCustomerLevel(employee.getUserLevel())) {
                ids.add(employee.getEmployeeID());
            }

            if (sellerId.equals(employee.getReportsTo())) {
                ids.add(employee.getEmployeeID());
            }
        }

        return ids.stream().distinct().toList();
    }

    // Kiểm tra tài khoản hiện tại có phải CUSTOMER.
    public boolean isCustomer(Integer employeeId) {
        if (employeeId == null) {
            return false;
        }

        return employeeRepository.findById(employeeId)
                .map(employee -> isCustomerLevel(
                        employee.getUserLevel()))
                .orElse(false);
    }

    public boolean isManagedBy(Integer employeeId, Integer sellerId) {
        if (employeeId == null || sellerId == null) {
            return false;
        }

        return employeeRepository.findById(employeeId)
                .map(employee -> sellerId.equals(
                        employee.getReportsTo()))
                .orElse(false);
    }

    private boolean isCustomerLevel(Integer userLevel) {
        return userLevel == null
                || (!Integer.valueOf(1).equals(userLevel)
                && !Integer.valueOf(2).equals(userLevel));
    }
}
