package com.devcamp.api.real_estate_backend.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.devcamp.api.real_estate_backend.model.Customer;
import com.devcamp.api.real_estate_backend.model.RealEstate;
import com.devcamp.api.real_estate_backend.repository.CustomerRepository;
import com.devcamp.api.real_estate_backend.repository.RealEstateRepository;

// Nghiệp vụ khách hàng.
@Service
public class CustomerService {

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private RealEstateRepository realEstateRepository;

    /**
     * Lấy danh sách khách hàng có phân trang.
     * Sau khi đọc dữ liệu, gắn thêm số lượng bất động sản của từng khách hàng.
     */
    public Page<Customer> getCustomers(int page, int size) {
        validatePagination(page, size);

        Pageable pageable = PageRequest.of(
                page, size, Sort.by("id").descending());

        Page<Customer> customers = customerRepository.findAll(pageable);
        attachRealEstateCounts(customers);

        return customers;
    }

    /**
     * Lấy chi tiết một khách hàng.
     */
    public Customer getCustomerById(Integer id) {
        validateId(id);

        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy khách hàng có ID: " + id));

        // Bổ sung số lượng bất động sản để trang chi tiết hiển thị.
        customer.setRealEstateCount(
                realEstateRepository.countByCustomerId(id));

        return customer;
    }

    /**
     * Tìm kiếm khách hàng theo tên, email hoặc số điện thoại.
     */
    public Page<Customer> searchCustomers(
            String keyword, int page, int size) {

        validatePagination(page, size);

        String normalizedKeyword = keyword == null || keyword.isBlank()
                ? null
                : keyword.trim();

        Pageable pageable = PageRequest.of(
                page, size, Sort.by("id").descending());

        Page<Customer> customers = customerRepository.searchCustomers(
                normalizedKeyword, pageable);

        attachRealEstateCounts(customers);

        return customers;
    }

    /**
     * Lấy danh sách bất động sản thuộc một khách hàng.
     * Sắp xếp tin mới nhất lên trước.
     */
    public Page<RealEstate> getCustomerRealEstates(
            Integer customerId, int page, int size) {

        validateId(customerId);
        validatePagination(page, size);

        // Kiểm tra khách hàng tồn tại trước khi trả danh sách.
        getCustomerById(customerId);

        Pageable pageable = PageRequest.of(
                page, size, Sort.by("id").descending());

        return realEstateRepository.findByCustomerId(
                customerId, pageable);
    }

    /**
     * Tạo khách hàng mới.
     */
    public Customer createCustomer(Customer customer) {
        validateCustomer(customer);

        // Backend tự sinh ID.
        customer.setId(null);

        LocalDateTime now = LocalDateTime.now();

        if (customer.getCreateDate() == null) {
            customer.setCreateDate(now);
        }

        customer.setUpdateDate(now);

        return customerRepository.save(customer);
    }

    /**
     * Cập nhật thông tin khách hàng.
     */
    public Customer updateCustomer(
            Integer id, Customer customer) {

        validateId(id);
        validateCustomer(customer);

        Customer existing = customerRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy khách hàng có ID: " + id));

        // Không cho client đổi ID hoặc ngày tạo.
        customer.setId(id);
        customer.setCreateDate(existing.getCreateDate());
        customer.setCreateBy(existing.getCreateBy());
        customer.setUpdateDate(LocalDateTime.now());

        return customerRepository.save(customer);
    }

    /**
     * Xóa khách hàng.
     *
     * Chặn xóa nếu khách hàng còn bất động sản liên kết để tránh
     * làm mất thông tin chủ sở hữu của các tin đăng.
     */
    public void deleteCustomer(Integer id) {
        validateId(id);

        Customer existing = customerRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy khách hàng có ID: " + id));

        if (realEstateRepository.existsByCustomerId(id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Không thể xóa khách hàng vì vẫn còn bất động sản liên kết. "
                            + "Vui lòng chuyển hoặc xóa các tin đăng trước.");
        }

        customerRepository.delete(existing);
    }

    /**
     * Gắn số lượng bất động sản cho toàn bộ khách hàng trong một trang.
     *
     * Sử dụng một truy vấn GROUP BY cho cả trang thay vì gọi
     * countByCustomerId cho từng dòng để tránh N+1.
     */
    private void attachRealEstateCounts(Page<Customer> page) {
        List<Customer> customers = page.getContent();

        if (customers.isEmpty()) {
            return;
        }

        List<Integer> customerIds = customers.stream()
                .map(Customer::getId)
                .toList();

        Map<Integer, Long> counts = realEstateRepository
                .countByCustomerIds(customerIds)
                .stream()
                .collect(Collectors.toMap(
                        RealEstateRepository.CustomerRealEstateCount::getCustomerId,
                        RealEstateRepository.CustomerRealEstateCount::getTotal));

        customers.forEach((customer) -> customer.setRealEstateCount(
                counts.getOrDefault(customer.getId(), 0L)));
    }

    private void validateId(Integer id) {
        if (id == null || id < 1) {
            throw new IllegalArgumentException(
                    "ID khách hàng phải lớn hơn 0");
        }
    }

    private void validatePagination(int page, int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new IllegalArgumentException(
                    "page phải >= 0, size phải từ 1 đến 100");
        }
    }

    private void validateCustomer(Customer customer) {
        if (customer == null) {
            throw new IllegalArgumentException(
                    "Dữ liệu khách hàng không được để trống");
        }

        if (customer.getContactName() != null
                && customer.getContactName().length() > 255) {
            throw new IllegalArgumentException(
                    "Tên liên hệ không được vượt quá 255 ký tự");
        }

        if (customer.getContactTitle() != null
                && customer.getContactTitle().length() > 30) {
            throw new IllegalArgumentException(
                    "Chức danh không được vượt quá 30 ký tự");
        }

        if (customer.getAddress() != null
                && customer.getAddress().length() > 200) {
            throw new IllegalArgumentException(
                    "Địa chỉ không được vượt quá 200 ký tự");
        }

        if (customer.getMobile() != null
                && customer.getMobile().length() > 80) {
            throw new IllegalArgumentException(
                    "Số điện thoại không được vượt quá 80 ký tự");
        }

        if (customer.getEmail() != null
                && customer.getEmail().length() > 24) {
            throw new IllegalArgumentException(
                    "Email không được vượt quá 24 ký tự theo schema hiện tại");
        }

        if (customer.getNote() != null
                && customer.getNote().length() > 5000) {
            throw new IllegalArgumentException(
                    "Ghi chú không được vượt quá 5000 ký tự");
        }
    }
}
