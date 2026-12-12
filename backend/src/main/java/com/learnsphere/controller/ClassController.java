package com.learnsphere.controller;

import com.learnsphere.model.OnlineClass;
import com.learnsphere.model.User;
import com.learnsphere.security.CurrentUserResolver;
import com.learnsphere.security.TenantContext;
import com.learnsphere.service.ClassService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/classes")
public class ClassController {
    private final ClassService classService;
    private final CurrentUserResolver currentUserResolver;

    public ClassController(ClassService classService, CurrentUserResolver currentUserResolver) {
        this.classService = classService;
        this.currentUserResolver = currentUserResolver;
    }

    @GetMapping
    public ResponseEntity<List<OnlineClass>> getClasses(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute) {
        User actor = currentUserResolver.requireUser(authorization);
        setTenant(actor, requestedInstitute);
        return ResponseEntity.ok(classService.getClassesForTenant(actor));
    }

    @PostMapping
    public ResponseEntity<OnlineClass> scheduleClass(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute,
            @RequestBody OnlineClass onlineClass) {
        User actor = currentUserResolver.requireUser(authorization);
        requireStaff(actor);
        String tenant = setTenant(actor, requestedInstitute);
        if (onlineClass.getInstituteId() != null && !onlineClass.getInstituteId().equalsIgnoreCase(tenant)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "The class does not match the active institute.");
        }
        onlineClass.setInstituteId(tenant);
        if ("TUTOR".equalsIgnoreCase(actor.getRole())) onlineClass.setTutorId(actor.getId());
        return ResponseEntity.ok(classService.scheduleClass(onlineClass));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<OnlineClass> updateStatus(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute,
            @PathVariable String id,
            @RequestBody Map<String, String> body) {
        User actor = currentUserResolver.requireUser(authorization);
        requireStaff(actor);
        setTenant(actor, requestedInstitute);
        OnlineClass updated = classService.updateStatus(id, body == null ? null : body.get("status"));
        return updated == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(updated);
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
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only staff can manage classes.");
        }
    }
}
