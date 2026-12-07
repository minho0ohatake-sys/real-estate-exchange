package com.devcamp.api.real_estate_backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.devcamp.api.real_estate_backend.dto.ProjectApprovalRequest;
import com.devcamp.api.real_estate_backend.model.Project;
import com.devcamp.api.real_estate_backend.service.ProjectService;

// REST API quản lý dự án.
@RestController
@CrossOrigin
@RequestMapping("/api/admin/projects")
public class AdminProjectController {

    @Autowired
    private ProjectService projectService;

    /**
     * Admin xem tất cả dự án, lọc theo trạng thái và từ khóa.
     */
    @GetMapping
    public Page<Project> getProjects(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return projectService.getAdminProjects(
                keyword,
                status,
                page,
                size);
    }

    // Duyệt dự án đang chờ.
    @PatchMapping("/{id}/approve")
    public Project approveProject(@PathVariable Integer id) {
        return projectService.approveProject(id);
    }

    // Từ chối dự án kèm lý do.
    @PatchMapping("/{id}/reject")
    public Project rejectProject(
            @PathVariable Integer id,
            @RequestBody(required = false) ProjectApprovalRequest request) {

        String reason = request == null ? null : request.getReason();

        return projectService.rejectProject(id, reason);
    }
}
