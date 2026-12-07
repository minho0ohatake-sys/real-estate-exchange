package com.devcamp.api.real_estate_backend.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.devcamp.api.real_estate_backend.model.AddressMap;
import com.devcamp.api.real_estate_backend.repository.AddressMapRepository;

// Nghiệp vụ bản đồ địa chỉ.
@Service
public class AddressMapService {

    @Autowired
    private AddressMapRepository addressMapRepository;

    public Page<AddressMap> getAddressMaps(int page, int size) {
        if (page < 0 || size < 1) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid page or size");
        }

        Pageable pageable = PageRequest.of(page, size, Sort.by("id").descending());
        return addressMapRepository.findAll(pageable);
    }

    public AddressMap getAddressMapById(Integer id) {
        return addressMapRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Address map not found with ID: " + id));
    }

    // Tạo bản đồ địa chỉ.
    public AddressMap createAddressMap(AddressMap addressMap) {
        if (addressMap.getId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "ID is required");
        }

        if (addressMapRepository.existsById(addressMap.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "ID already exists");
        }

        validateAddressMap(addressMap);
        return addressMapRepository.save(addressMap);
    }

    // Cập nhật bản đồ địa chỉ.
    public AddressMap updateAddressMap(Integer id, AddressMap addressMap) {
        AddressMap existing = getAddressMapById(id);

        validateAddressMap(addressMap);

        existing.setAddress(addressMap.getAddress());
        existing.setLat(addressMap.getLat());
        existing.setLng(addressMap.getLng());

        return addressMapRepository.save(existing);
    }

    public void deleteAddressMap(Integer id) {
        AddressMap existing = getAddressMapById(id);
        addressMapRepository.delete(existing);
    }

    private void validateAddressMap(AddressMap addressMap) {
        if (addressMap.getAddress() == null
                || addressMap.getAddress().trim().isEmpty()
                || addressMap.getAddress().length() > 5000
                || addressMap.getLat() == null
                || addressMap.getLng() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Address, latitude and longitude are required");
        }
    }
}