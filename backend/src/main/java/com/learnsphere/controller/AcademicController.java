package com.learnsphere.controller;

import com.learnsphere.model.User;
import com.learnsphere.security.CurrentUserResolver;
import com.learnsphere.service.AcademicService;
import com.learnsphere.service.AcademicService.BatchView;
import com.learnsphere.service.AcademicService.CourseProgressView;
import com.learnsphere.service.AcademicService.CreateBatchRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/academic")
public class AcademicController {
    private final AcademicService academicService;
    private final CurrentUserResolver currentUserResolver;

    public AcademicController(AcademicService academicService, CurrentUserResolver currentUserResolver) {
        this.academicService = academicService;
        this.currentUserResolver = currentUserResolver;
    }

    @GetMapping("/batches")
    public List<BatchView> batches(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute) {
        User actor = currentUserResolver.requireUser(authorization);
        return academicService.getBatches(currentUserResolver.resolveTenant(actor, requestedInstitute), actor);
    }

    @PostMapping("/batches")
    public ResponseEntity<BatchView> createBatch(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute,
            @RequestBody CreateBatchRequest request) {
        User actor = currentUserResolver.requireUser(authorization);
        String tenant = currentUserResolver.resolveTenant(actor, requestedInstitute);
        return ResponseEntity.status(HttpStatus.CREATED).body(academicService.createBatch(tenant, actor, request));
    }

    @PutMapping("/batches/{batchId}/students/{studentId}")
    public BatchView assignStudent(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute,
            @PathVariable String batchId,
            @PathVariable String studentId) {
        User actor = currentUserResolver.requireUser(authorization);
        String tenant = currentUserResolver.resolveTenant(actor, requestedInstitute);
        return academicService.assignStudent(tenant, actor, batchId, studentId);
    }

    @GetMapping("/enrollments")
    public List<String> enrollments(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        return academicService.getEnrollments(currentUserResolver.requireUser(authorization));
    }

    @PostMapping("/enrollments/{courseId}")
    public List<String> enroll(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId) {
        return academicService.enroll(currentUserResolver.requireUser(authorization), courseId);
    }

    @GetMapping("/course-progress")
    public List<CourseProgressView> courseProgress(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        return academicService.getCourseProgress(currentUserResolver.requireUser(authorization));
    }

    @PutMapping("/course-progress/{courseId}")
    public List<CourseProgressView> setModuleCompletion(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @RequestBody Map<String, Object> body) {
        User actor = currentUserResolver.requireUser(authorization);
        String moduleName = body == null || !(body.get("moduleName") instanceof String value) ? "" : value;
        boolean completed = body != null && Boolean.TRUE.equals(body.get("completed"));
        if (moduleName.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A course module is required.");
        }
        return academicService.setModuleCompletion(actor, courseId, moduleName, completed);
    }
}
