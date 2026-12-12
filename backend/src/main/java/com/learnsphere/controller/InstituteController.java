package com.learnsphere.controller;

import com.learnsphere.model.Institute;
import com.learnsphere.model.InstituteProvisionRequest;
import com.learnsphere.model.InstituteProvisionResponse;
import com.learnsphere.model.User;
import com.learnsphere.security.CurrentUserResolver;
import com.learnsphere.security.TemporaryPasswordGenerator;
import com.learnsphere.service.InstituteService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/institutes")
public class InstituteController {
    private final InstituteService instituteService;
    private final CurrentUserResolver currentUserResolver;

    public InstituteController(InstituteService instituteService, CurrentUserResolver currentUserResolver) {
        this.instituteService = instituteService;
        this.currentUserResolver = currentUserResolver;
    }

    @GetMapping
    public ResponseEntity<List<Institute>> getAllInstitutes() {
        return ResponseEntity.ok(instituteService.getAllInstitutes());
    }

    @PostMapping
    public ResponseEntity<?> registerInstitute(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody InstituteProvisionRequest request) {
        User actor = null;
        if (authorization != null && !authorization.isBlank()) {
            actor = currentUserResolver.requireUser(authorization);
            if (!"SUPER_ADMIN".equalsIgnoreCase(actor.getRole())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the Super Admin can provision institutes.");
            }
        } else if (request == null || !request.isPendingApproval()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Institute applications must be submitted for approval.");
        }

        if (request == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Institute details are required."));
        }
        boolean pendingApproval = actor == null;
        String initialPassword = pendingApproval
                ? request.getAdminPassword()
                : TemporaryPasswordGenerator.generate();
        try {
            InstituteProvisionResponse provisioned = instituteService.provisionInstitute(
                    request,
                    initialPassword,
                    pendingApproval,
                    !pendingApproval);
            return ResponseEntity.status(HttpStatus.CREATED).body(provisioned);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @PatchMapping("/{code}/status")
    public ResponseEntity<?> updateStatus(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String code,
            @RequestBody Map<String, String> body) {
        User actor = currentUserResolver.requireUser(authorization);
        if (!"SUPER_ADMIN".equalsIgnoreCase(actor.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the Super Admin can update institute status.");
        }
        String status = body == null ? null : body.get("status");
        try {
            Institute updated = instituteService.updateStatus(code, status);
            return updated == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(updated);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }
}
