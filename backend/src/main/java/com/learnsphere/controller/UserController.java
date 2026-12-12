package com.learnsphere.controller;

import com.learnsphere.model.User;
import com.learnsphere.security.CurrentUserResolver;
import com.learnsphere.security.TemporaryPasswordGenerator;
import com.learnsphere.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/users")
public class UserController {
    private final UserService userService;
    private final CurrentUserResolver currentUserResolver;

    public UserController(UserService userService, CurrentUserResolver currentUserResolver) {
        this.userService = userService;
        this.currentUserResolver = currentUserResolver;
    }

    @GetMapping
    public List<User> getAllUsers(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute) {
        User actor = currentUserResolver.requireUser(authorization);
        String tenantId = currentUserResolver.resolveTenant(actor, requestedInstitute);
        requireStaff(actor);
        Set<String> tutorStudentIds = independentTutorStudentIds(actor);
        return userService.getAllUsers().stream()
                .distinct()
                .filter(user -> canViewUser(actor, tenantId, user, tutorStudentIds))
                .toList();
    }

    @GetMapping("/students")
    public List<User> getStudents(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute) {
        return usersByRole(authorization, requestedInstitute, "STUDENT");
    }

    @GetMapping("/tutors")
    public List<User> getTutors(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute) {
        return usersByRole(authorization, requestedInstitute, "TUTOR");
    }

    @PostMapping("/students")
    public ResponseEntity<?> registerStudent(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute,
            @RequestBody User student) {
        return createMember(authorization, requestedInstitute, student, "STUDENT");
    }

    @PostMapping("/tutors")
    public ResponseEntity<?> registerTutor(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute,
            @RequestBody User tutor) {
        return createMember(authorization, requestedInstitute, tutor, "TUTOR");
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<?> updateUserStatus(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String id,
            @RequestBody Map<String, String> body) {
        User actor = currentUserResolver.requireUser(authorization);
        User target = userService.getUserById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
        if (!"SUPER_ADMIN".equalsIgnoreCase(actor.getRole())) {
            if (!"INSTITUTE_ADMIN".equalsIgnoreCase(actor.getRole()) ||
                    !actor.getInstituteId().equalsIgnoreCase(target.getInstituteId()) ||
                    "INSTITUTE_ADMIN".equalsIgnoreCase(target.getRole())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot change this account's status.");
            }
        }
        String status = body == null || body.get("status") == null ? "" : body.get("status").trim();
        if (!List.of("Active", "Inactive", "Suspended").contains(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose Active, Inactive, or Suspended.");
        }
        return ResponseEntity.ok(userService.updateUserStatus(id, status));
    }

    @PostMapping("/{id}/password/reset")
    public ResponseEntity<?> resetUserPassword(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String id) {
        User actor = currentUserResolver.requireUser(authorization);
        User target = userService.getUserById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
        boolean targetIsMember = "STUDENT".equalsIgnoreCase(target.getRole())
                || "TUTOR".equalsIgnoreCase(target.getRole());
        boolean targetIsInstituteAdmin = "INSTITUTE_ADMIN".equalsIgnoreCase(target.getRole());
        boolean canReset = "SUPER_ADMIN".equalsIgnoreCase(actor.getRole())
                && (targetIsMember || targetIsInstituteAdmin)
                || "INSTITUTE_ADMIN".equalsIgnoreCase(actor.getRole())
                && targetIsMember
                && actor.getInstituteId().equalsIgnoreCase(target.getInstituteId());
        if (!canReset) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot reset this account's password.");
        }

        String temporaryPassword = TemporaryPasswordGenerator.generate();
        userService.resetPassword(target.getId(), temporaryPassword);
        return ResponseEntity.ok(Map.of(
                "email", target.getEmail(),
                "username", target.getUsername(),
                "temporaryPassword", temporaryPassword));
    }

    private List<User> usersByRole(String authorization, String requestedInstitute, String role) {
        User actor = currentUserResolver.requireUser(authorization);
        String tenantId = currentUserResolver.resolveTenant(actor, requestedInstitute);
        requireStaff(actor);
        Set<String> tutorStudentIds = independentTutorStudentIds(actor);
        return userService.getAllUsers().stream()
                .distinct()
                .filter(user -> role.equalsIgnoreCase(user.getRole()))
                .filter(user -> canViewUser(actor, tenantId, user, tutorStudentIds))
                .toList();
    }

    private ResponseEntity<?> createMember(
            String authorization, String requestedInstitute, User member, String role) {
        User actor = currentUserResolver.requireUser(authorization);
        if (member == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Account details are required."));
        }
        String tenantId = requestedInstitute == null || requestedInstitute.isBlank()
                ? member.getInstituteId()
                : requestedInstitute;
        if (tenantId == null || tenantId.isBlank()) tenantId = actor.getInstituteId();
        tenantId = currentUserResolver.resolveTenant(actor, tenantId);
        if ("SYSTEM".equalsIgnoreCase(tenantId)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Member accounts must belong to an institute or the independent workspace."));
        }
        boolean individualTutorCreatingStudent = "TUTOR".equalsIgnoreCase(actor.getRole())
                && "STUDENT".equalsIgnoreCase(role)
                && "INDEPENDENT".equalsIgnoreCase(actor.getInstituteId())
                && "INDEPENDENT".equalsIgnoreCase(tenantId);
        if (!"INSTITUTE_ADMIN".equalsIgnoreCase(actor.getRole()) &&
                !"SUPER_ADMIN".equalsIgnoreCase(actor.getRole()) &&
                !individualTutorCreatingStudent) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only institute administrators can add members.");
        }
        if (member.getEmail() == null || member.getEmail().isBlank() ||
                member.getPassword() == null || member.getPassword().length() < 8) {
            return ResponseEntity.badRequest().body(Map.of("message", "A valid email and a password of at least 8 characters are required."));
        }
        if (userService.existsByEmail(member.getEmail())) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "An account with this email already exists."));
        }
        member.setRole(role);
        member.setInstituteId(tenantId);
        User created = individualTutorCreatingStudent
                ? userService.registerIndependentStudentForTutor(member, actor.getId())
                : userService.registerUser(member);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    private Set<String> independentTutorStudentIds(User actor) {
        if ("TUTOR".equalsIgnoreCase(actor.getRole()) &&
                "INDEPENDENT".equalsIgnoreCase(actor.getInstituteId())) {
            return Set.copyOf(userService.getIndependentStudentIdsForTutor(actor.getId()));
        }
        return Set.of();
    }

    private boolean canViewUser(User actor, String tenantId, User user, Set<String> tutorStudentIds) {
        if ("TUTOR".equalsIgnoreCase(actor.getRole()) &&
                "INDEPENDENT".equalsIgnoreCase(actor.getInstituteId())) {
            return actor.getId().equals(user.getId()) || tutorStudentIds.contains(user.getId());
        }
        return ("SUPER_ADMIN".equalsIgnoreCase(actor.getRole()) &&
                        "SYSTEM".equalsIgnoreCase(tenantId)) ||
                tenantId.equalsIgnoreCase(user.getInstituteId()) ||
                "SUPER_ADMIN".equalsIgnoreCase(user.getRole());
    }

    private void requireStaff(User actor) {
        if (!"SUPER_ADMIN".equalsIgnoreCase(actor.getRole()) &&
                !"INSTITUTE_ADMIN".equalsIgnoreCase(actor.getRole()) &&
                !"TUTOR".equalsIgnoreCase(actor.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to browse institute members.");
        }
    }
}
