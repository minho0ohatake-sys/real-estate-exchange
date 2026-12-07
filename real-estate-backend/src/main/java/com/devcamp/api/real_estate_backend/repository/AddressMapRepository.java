package com.devcamp.api.real_estate_backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.devcamp.api.real_estate_backend.model.AddressMap;

// Truy vấn dữ liệu bản đồ địa chỉ.
@Repository
public interface AddressMapRepository extends JpaRepository<AddressMap, Integer> {

}
