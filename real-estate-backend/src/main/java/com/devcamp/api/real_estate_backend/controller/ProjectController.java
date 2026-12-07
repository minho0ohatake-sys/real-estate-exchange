package com.devcamp.api.real_estate_backend.controller;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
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

import com.devcamp.api.real_estate_backend.dto.ProjectLookupResponse;
import com.devcamp.api.real_estate_backend.model.Project;
import com.devcamp.api.real_estate_backend.model.RealEstate;
import com.devcamp.api.real_estate_backend.service.ProjectService;

// REST API quản lý dự án.
@RestController
@CrossOrigin
@RequestMapping("/api/projects")
public class ProjectController {

    @Autowired
    private ProjectService projectService;

    @GetMapping
    public Page<Project> getProjects(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return projectService.getProjects(page, size);
    }

    /**
     * Danh sách dự án do chính người dùng hiện tại tạo.
     * Phải khai báo trước /{id} để tránh nhầm đường dẫn.
     */
    @GetMapping("/my")
    public Page<Project> getMyProjects(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return projectService.getMyProjects(
                keyword,
                status,
                page,
                size);
    }

    /**
     * Danh sách gọn dự án đã duyệt, lọc theo tỉnh/quận.
     */
    @GetMapping("/lookup")
    public List<ProjectLookupResponse> getProjectLookup(
            @RequestParam(required = false) Integer provinceId,
            @RequestParam(required = false) Integer districtId) {

        return projectService.getProjectLookup(
                provinceId,
                districtId);
    }

    // Tìm kiếm dự án.
    @GetMapping("/search")
    public Page<Project> searchProjects(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Integer provinceId,
            @RequestParam(required = false) Integer districtId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return projectService.searchProjects(
                keyword,
                provinceId,
                districtId,
                page,
                size);
    }

    @GetMapping("/{id}")
    public Project getProjectById(@PathVariable Integer id) {
        return projectService.getProjectById(id);
    }

    /**
     * Danh sách tin đăng đã duyệt thuộc dự án.
     */
    @GetMapping("/{id}/real-estates")
    public Page<RealEstate> getProjectRealEstates(
            @PathVariable Integer id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "9") int size) {

        return projectService.getProjectRealEstates(id, page, size);
    }

    // Tạo dự án bất động sản mới.
    @PostMapping
    public Project createProject(@RequestBody Project project) {
        return projectService.createProject(project);
    }

    // Cập nhật thông tin dự án.
    @PutMapping("/{id}")
    public Project updateProject(
            @PathVariable Integer id,
            @RequestBody Project project) {

        return projectService.updateProject(id, project);
    }

    // Xóa dự án bất động sản.
    @DeleteMapping("/{id}")
    public Map<String, String> deleteProject(
            @PathVariable Integer id) {

        return projectService.deleteProject(id);
    }
}
