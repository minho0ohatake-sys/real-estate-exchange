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

import com.devcamp.api.real_estate_backend.model.Location;
import com.devcamp.api.real_estate_backend.service.LocationService;

// REST API quản lý vị trí.
@RestController
@CrossOrigin
@RequestMapping("/api/locations")
public class LocationController {

    @Autowired
    private LocationService locationService;

    @GetMapping
    public ResponseEntity<Page<Location>> getAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(locationService.getLocations(page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Location> getById(@PathVariable Integer id) {
        return ResponseEntity.ok(locationService.getLocationById(id));
    }

    // Tạo vị trí.
    @PostMapping
    public ResponseEntity<Location> create(@RequestBody Location location) {
        Location created = locationService.createLocation(location);

        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // Cập nhật vị trí.
    @PutMapping("/{id}")
    public ResponseEntity<Location> update(
            @PathVariable Integer id,
            @RequestBody Location location) {

        return ResponseEntity.ok(locationService.updateLocation(id, location));
    }

    // Xóa vị trí.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        locationService.deleteLocation(id);
        return ResponseEntity.noContent().build();
    }
}