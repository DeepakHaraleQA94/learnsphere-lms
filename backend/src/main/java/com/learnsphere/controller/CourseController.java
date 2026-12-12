package com.learnsphere.controller;

import com.learnsphere.model.Course;
import com.learnsphere.model.StudyMaterial;
import com.learnsphere.model.User;
import com.learnsphere.security.CurrentUserResolver;
import com.learnsphere.security.TenantContext;
import com.learnsphere.service.CourseService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/courses")
public class CourseController {
    private final CourseService courseService;
    private final CurrentUserResolver currentUserResolver;

    public CourseController(CourseService courseService, CurrentUserResolver currentUserResolver) {
        this.courseService = courseService;
        this.currentUserResolver = currentUserResolver;
    }

    @GetMapping
    public ResponseEntity<List<Course>> getCourses(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute) {
        User actor = currentUserResolver.requireUser(authorization);
        setTenant(actor, requestedInstitute);
        List<Course> courses = courseService.getCoursesForTenant();
        if ("TUTOR".equalsIgnoreCase(actor.getRole()) &&
                "INDEPENDENT".equalsIgnoreCase(actor.getInstituteId())) {
            courses = courses.stream()
                    .filter(course -> actor.getId().equals(course.getTutorId()))
                    .toList();
        }
        return ResponseEntity.ok(courses);
    }

    @PostMapping
    public ResponseEntity<Course> createCourse(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute,
            @RequestBody Course course) {
        User actor = currentUserResolver.requireUser(authorization);
        requireStaff(actor);
        String tenant = setTenant(actor, requestedInstitute);
        if ("TUTOR".equalsIgnoreCase(actor.getRole()) &&
                !"INDEPENDENT".equalsIgnoreCase(actor.getInstituteId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only independent tutors can create courses. Ask your institute administrator to add one.");
        }
        if (course.getInstituteId() != null && !course.getInstituteId().equalsIgnoreCase(tenant)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "The course does not match the active institute.");
        }
        course.setInstituteId(tenant);
        if ("TUTOR".equalsIgnoreCase(actor.getRole())) course.setTutorId(actor.getId());
        return ResponseEntity.ok(courseService.addCourse(course));
    }

    @GetMapping("/materials")
    public ResponseEntity<List<StudyMaterial>> getMaterials(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute) {
        User actor = currentUserResolver.requireUser(authorization);
        setTenant(actor, requestedInstitute);
        return ResponseEntity.ok(courseService.getMaterialsForTenant(actor));
    }

    @PostMapping("/materials")
    public ResponseEntity<StudyMaterial> uploadMaterial(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute,
            @RequestBody StudyMaterial material) {
        User actor = currentUserResolver.requireUser(authorization);
        requireStaff(actor);
        String tenant = setTenant(actor, requestedInstitute);
        if (material.getInstituteId() != null && !material.getInstituteId().equalsIgnoreCase(tenant)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "The material does not match the active institute.");
        }
        material.setInstituteId(tenant);
        return ResponseEntity.ok(courseService.addMaterial(material));
    }

    private String setTenant(User actor, String requestedInstitute) {
        String tenant = currentUserResolver.resolveTenant(actor, requestedInstitute);
        TenantContext.setTenantId(tenant);
        return tenant;
    }

    private void requireStaff(User actor) {
        if (!"SUPER_ADMIN".equalsIgnoreCase(actor.getRole()) &&
                !"INSTITUTE_ADMIN".equalsIgnoreCase(actor.getRole()) &&
                !"TUTOR".equalsIgnoreCase(actor.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only staff can manage course content.");
        }
    }
}
