package com.devcamp.api.real_estate_backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.devcamp.api.real_estate_backend.model.Location;

// Truy vấn dữ liệu vị trí.
@Repository
public interface LocationRepository extends JpaRepository<Location, Integer> {

}