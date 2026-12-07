
package com.devcamp.api.real_estate_backend.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.devcamp.api.real_estate_backend.model.Location;
import com.devcamp.api.real_estate_backend.repository.LocationRepository;

// Nghiệp vụ vị trí.
@Service
public class LocationService {

    @Autowired
    private LocationRepository locationRepository;

    public Page<Location> getLocations(int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("id").descending());
        return locationRepository.findAll(pageable);
    }

    public Location getLocationById(Integer id) {
        return locationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Location not found with ID: " + id));
    }

    public Location createLocation(Location location) {
        location.setId(null);
        return locationRepository.save(location);
    }

    // Cập nhật vị trí.
    public Location updateLocation(Integer id, Location location) {
        Location existingLocation = getLocationById(id);

        existingLocation.setLatitude(location.getLatitude());
        existingLocation.setLongitude(location.getLongitude());

        return locationRepository.save(existingLocation);
    }

    public void deleteLocation(Integer id) {
        Location existingLocation = getLocationById(id);
        locationRepository.delete(existingLocation);
    }
}