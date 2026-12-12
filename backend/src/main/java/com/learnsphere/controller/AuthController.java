package com.learnsphere.controller;

import com.learnsphere.model.RegisterRequest;
import com.learnsphere.model.User;
import com.learnsphere.security.AuthTokenService;
import com.learnsphere.security.CurrentUserResolver;
import com.learnsphere.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/auth")
public class AuthController {
    private final UserService userService;
    private final AuthTokenService tokenService;
    private final CurrentUserResolver currentUserResolver;

    public AuthController(
            UserService userService,
            AuthTokenService tokenService,
            CurrentUserResolver currentUserResolver) {
        this.userService = userService;
        this.tokenService = tokenService;
        this.currentUserResolver = currentUserResolver;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody RegisterRequest request) {
        try {
            tokenService.requireConfigured();
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of("message", ex.getMessage()));
        }
        if (request == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Request body cannot be empty."));
        }

        String email = request.getEmail();
        if (email == null || email.isBlank() || !email.contains("@")) {
            return ResponseEntity.badRequest().body(Map.of("message", "A valid email address is required."));
        }

        String password = request.getPassword();
        if (password == null || password.trim().length() < 8) {
            return ResponseEntity.badRequest().body(Map.of("message", "Password must be at least 8 characters long."));
        }

        String firstName = request.getFirstName();
        if (firstName == null || firstName.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "First name is required."));
        }

        // Check for existing user with this email
        if (userService.existsByEmail(email)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "An account with this email address already exists. Please sign in instead."));
        }

        String role = request.getRole() != null && !request.getRole().isBlank()
                ? request.getRole().trim().toUpperCase() : "STUDENT";
        if (!"STUDENT".equals(role) && !"TUTOR".equals(role)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Only student and tutor accounts can be registered through this endpoint."));
        }

        User actor = null;
        if (authHeader != null && !authHeader.isBlank()) {
            try {
                actor = currentUserResolver.requireUser(authHeader);
            } catch (ResponseStatusException ex) {
                return ResponseEntity.status(ex.getStatusCode())
                        .body(Map.of("message", ex.getReason() == null ? "The session is invalid." : ex.getReason()));
            }
        }

        String requestedInstituteId = request.getInstituteId();
        String instId;
        if (actor == null) {
            if (requestedInstituteId != null && !requestedInstituteId.isBlank() &&
                    !"INDEPENDENT".equalsIgnoreCase(requestedInstituteId.trim())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("message", "Ask your institute administrator to create or invite an institute-linked account."));
            }
            instId = "INDEPENDENT";
        } else if ("INSTITUTE_ADMIN".equalsIgnoreCase(actor.getRole())) {
            if (requestedInstituteId != null && !requestedInstituteId.isBlank() &&
                    !actor.getInstituteId().equalsIgnoreCase(requestedInstituteId.trim())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("message", "Institute administrators can only add members to their own institute."));
            }
            instId = actor.getInstituteId();
        } else if ("SUPER_ADMIN".equalsIgnoreCase(actor.getRole())) {
            instId = requestedInstituteId == null || requestedInstituteId.isBlank()
                    ? "INDEPENDENT"
                    : requestedInstituteId.trim().toUpperCase();
        } else {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Only an institute administrator or Super Admin can add institute members."));
        }
        if ("SYSTEM".equalsIgnoreCase(instId)) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Member accounts must belong to an institute or the independent workspace."));
        }

        User user = new User();
        user.setFirstName(firstName.trim());
        user.setLastName(request.getLastName() != null ? request.getLastName().trim() : "");
        user.setEmail(email.trim().toLowerCase());
        user.setPassword(password);
        user.setUsername(request.getUsername());
        user.setMobile(request.getMobile() != null ? request.getMobile().trim() : "");
        user.setRole(role);
        user.setInstituteId(instId);
        user.setQualification(request.getQualification());
        user.setSpecialization(request.getSpecialization());
        user.setExperience(request.getExperience());
        user.setCourseEnrolled(request.getCourseEnrolled());
        user.setBatch(request.getBatch());
        user.setSkills(request.getSkills());
        user.setAvatar(request.getAvatar());
        user.setStatus("Active");

        User registered;
        try {
            registered = userService.registerUser(user);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }

        String token = tokenService.issue(registered);

        Map<String, Object> response = new HashMap<>();
        response.put("token", token);
        response.put("user", registered);
        response.put("message", "User registered successfully");
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> credentials) {
        try {
            tokenService.requireConfigured();
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of("message", ex.getMessage()));
        }
        if (credentials == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Missing credentials."));
        }

        String loginIdentifier = credentials.get("email");
        String password = credentials.get("password");
        String role = credentials.get("role");

        if (loginIdentifier == null || loginIdentifier.isBlank() || password == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Username or email and password are required."));
        }

        Optional<User> userOpt = userService.authenticate(loginIdentifier, password, role);

        if (userOpt.isPresent()) {
            User user = userOpt.get();

            if (!"Active".equalsIgnoreCase(user.getStatus())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("message", "This account is not active. Please contact your institution administrator."));
            }

            Map<String, Object> response = new HashMap<>();
            response.put("token", tokenService.issue(user));
            response.put("user", user);
            response.put("message", "Login successful");
            return ResponseEntity.ok(response);
        } else {
            // Provide informative response
            if (userService.existsByEmail(loginIdentifier) || userService.existsByUsername(loginIdentifier)) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("message", "Invalid password. Please check your credentials and try again."));
            } else {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("message", "No registered account found with username or email '" + loginIdentifier.trim() + "'. Please register first."));
            }
        }
    }

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        try {
            return ResponseEntity.ok(Map.of("user", currentUserResolver.requireUser(authHeader)));
        } catch (ResponseStatusException ex) {
            return ResponseEntity.status(ex.getStatusCode()).body(Map.of("message", ex.getReason()));
        }
    }

    @PostMapping("/change-password")
    public ResponseEntity<?> changePassword(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, String> request) {
        User actor = currentUserResolver.requireUser(authHeader);
        if (request == null || request.get("currentPassword") == null || request.get("newPassword") == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Current and new passwords are required."));
        }
        try {
            userService.changePassword(actor.getId(), request.get("currentPassword"), request.get("newPassword"));
            return ResponseEntity.ok(Map.of("message", "Password updated successfully."));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout() {
        return ResponseEntity.ok(Map.of("message", "Logged out successfully"));
    }

}
