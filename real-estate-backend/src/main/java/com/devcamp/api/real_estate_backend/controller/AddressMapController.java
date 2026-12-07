package com.devcamp.api.real_estate_backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.devcamp.api.real_estate_backend.model.AddressMap;
import com.devcamp.api.real_estate_backend.service.AddressMapService;

// REST API quản lý bản đồ địa chỉ.
@RestController
@CrossOrigin
@RequestMapping("/api/address-maps")
public class AddressMapController {

    @Autowired
    private AddressMapService addressMapService;

    @GetMapping
    public ResponseEntity<Page<AddressMap>> getAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                addressMapService.getAddressMaps(page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<AddressMap> getById(@PathVariable Integer id) {
        return ResponseEntity.ok(
                addressMapService.getAddressMapById(id));
    }

    // Tạo bản đồ địa chỉ.
    @PostMapping
    public ResponseEntity<AddressMap> create(
            @RequestBody AddressMap addressMap) {

        AddressMap created = addressMapService.createAddressMap(addressMap);

        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // Cập nhật bản đồ địa chỉ.
    @PutMapping("/{id}")
    public ResponseEntity<AddressMap> update(
            @PathVariable Integer id,
            @RequestBody AddressMap addressMap) {

        return ResponseEntity.ok(
                addressMapService.updateAddressMap(id, addressMap));
    }

    // Xóa bản đồ địa chỉ.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        addressMapService.deleteAddressMap(id);
        return ResponseEntity.noContent().build();
    }
}