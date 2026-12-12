package com.learnsphere.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.learnsphere.model.User;
import com.learnsphere.security.TenantContext;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

@Service
public class UserService {
    private static final String USER_SELECT = """
        SELECT u.id, u.institute_code, r.code AS role, u.first_name, u.last_name,
               u.email, u.mobile, u.username, u.password_hash, u.avatar_url,
               u.status, COALESCE(sp.qualification, tp.qualification) AS qualification,
               tp.specialization, tp.experience_years AS experience,
               COALESCE(sp.skills_json, tp.skills_json) AS skills_json,
               (SELECT b.name FROM student_academic_details sd
                  JOIN batches b ON b.id = sd.batch_id
                 WHERE sd.user_id = u.id ORDER BY sd.id LIMIT 1) AS batch_name
          FROM users u
          JOIN user_roles ur ON ur.user_id = u.id
          JOIN roles r ON r.id = ur.role_id
          LEFT JOIN student_profiles sp ON sp.user_id = u.id
          LEFT JOIN tutor_profiles tp ON tp.user_id = u.id
        """;

    private final JdbcTemplate jdbc;
    private final PasswordEncoder passwordEncoder;
    private final ObjectMapper objectMapper;

    public UserService(JdbcTemplate jdbc, PasswordEncoder passwordEncoder, ObjectMapper objectMapper) {
        this.jdbc = jdbc;
        this.passwordEncoder = passwordEncoder;
        this.objectMapper = objectMapper;
    }

    public List<User> getUsersByRole(String role) {
        if (role == null || role.isBlank()) return getAllUsers();
        return jdbc.query(USER_SELECT + " WHERE r.code = ?", this::mapUser, role.trim().toUpperCase(Locale.ROOT));
    }

    public Optional<User> findByEmail(String email) {
        if (email == null || email.isBlank()) return Optional.empty();
        return jdbc.query(USER_SELECT + " WHERE LOWER(u.email) = ?",
            this::mapUser, email.trim().toLowerCase(Locale.ROOT)).stream().findFirst();
    }

    public boolean existsByEmail(String email) {
        if (email == null || email.isBlank()) return false;
        Integer count = jdbc.queryForObject(
            "SELECT COUNT(*) FROM users WHERE LOWER(email) = ?",
            Integer.class,
            email.trim().toLowerCase(Locale.ROOT));
        return count != null && count > 0;
    }

    public boolean existsByUsername(String username) {
        if (username == null || username.isBlank()) return false;
        Integer count = jdbc.queryForObject(
            "SELECT COUNT(*) FROM users WHERE LOWER(username) = ?",
            Integer.class,
            username.trim().toLowerCase(Locale.ROOT));
        return count != null && count > 0;
    }

    public Optional<User> getUserById(String id) {
        if (id == null || id.isBlank()) return Optional.empty();
        return jdbc.query(USER_SELECT + " WHERE u.id = ?", this::mapUser, id.trim()).stream().findFirst();
    }

    public Optional<User> authenticate(String email, String password) {
        return authenticate(email, password, null);
    }

    public Optional<User> authenticate(String identifier, String password, String role) {
        if (identifier == null || password == null) return Optional.empty();
        String normalizedIdentifier = identifier.trim().toLowerCase(Locale.ROOT);
        List<User> matches = jdbc.query(
            USER_SELECT + " WHERE LOWER(u.email) = ? OR LOWER(u.username) = ?",
            this::mapUser,
            normalizedIdentifier,
            normalizedIdentifier);
        return matches.stream()
            .filter(user -> user.getPassword() != null && passwordEncoder.matches(password, user.getPassword()))
            .filter(user -> role == null || role.isBlank() || role.equalsIgnoreCase(user.getRole()))
            .findFirst();
    }

    @Transactional
    public User registerUser(User user) {
        if (user == null) throw new IllegalArgumentException("Account details are required.");
        if (user.getEmail() == null || user.getEmail().isBlank() || !user.getEmail().contains("@")) {
            throw new IllegalArgumentException("A valid email address is required.");
        }
        if (user.getPassword() == null || user.getPassword().length() < 8) {
            throw new IllegalArgumentException("Password must be at least 8 characters long.");
        }

        String role = user.getRole() == null || user.getRole().isBlank()
            ? "STUDENT"
            : user.getRole().trim().toUpperCase(Locale.ROOT);
        if (!List.of("SUPER_ADMIN", "INSTITUTE_ADMIN", "TUTOR", "STUDENT").contains(role)) {
            throw new IllegalArgumentException("Choose a supported account role.");
        }
        String email = user.getEmail().trim().toLowerCase(Locale.ROOT);
        String instituteCode = user.getInstituteId();
        if (instituteCode == null || instituteCode.isBlank()) {
            instituteCode = TenantContext.getTenantId();
        }
        if (instituteCode == null || instituteCode.isBlank()) {
            instituteCode = "INDEPENDENT";
        }
        instituteCode = instituteCode.trim().toUpperCase(Locale.ROOT);

        if ("SUPER_ADMIN".equals(role) && !"SYSTEM".equals(instituteCode)) {
            throw new IllegalArgumentException("Super Admin accounts must use the SYSTEM context.");
        }
        if (!List.of("INDEPENDENT", "SYSTEM").contains(instituteCode) &&
                !instituteExists(instituteCode)) {
            throw new IllegalArgumentException("The selected institute does not exist.");
        }

        String username = resolveUsername(user.getUsername(), email);
        String id = user.getId() == null || user.getId().isBlank()
            ? UUID.randomUUID().toString()
            : user.getId();
        String status = user.getStatus() == null || user.getStatus().isBlank()
            ? "Active"
            : user.getStatus();
        String accountType = "INDEPENDENT".equals(instituteCode) || "SYSTEM".equals(instituteCode)
            ? "INDEPENDENT"
            : "INSTITUTE_LINKED";
        String skillsJson = serializeSkills(user.getSkills());

        try {
            jdbc.update(
                """
                INSERT INTO users
                    (id, institute_code, email, password_hash, username, first_name, last_name,
                     mobile, avatar_url, account_type, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                id,
                instituteCode,
                email,
                passwordEncoder.encode(user.getPassword()),
                username,
                user.getFirstName() == null ? "" : user.getFirstName().trim(),
                user.getLastName() == null ? "" : user.getLastName().trim(),
                user.getMobile(),
                user.getAvatar(),
                accountType,
                status);
            jdbc.update(
                "INSERT INTO user_roles (user_id, role_id) VALUES (?, (SELECT id FROM roles WHERE code = ?))",
                id,
                role);

            if (!List.of("INDEPENDENT", "SYSTEM").contains(instituteCode)) {
                String instituteId = jdbc.queryForObject(
                    "SELECT id FROM institutes WHERE code = ?",
                    String.class,
                    instituteCode);
                jdbc.update(
                    "INSERT INTO institute_members (id, institute_id, user_id, role_in_institute, status) VALUES (?, ?, ?, ?, ?)",
                    UUID.randomUUID().toString(),
                    instituteId,
                    id,
                    role,
                    status.equalsIgnoreCase("Active") ? "Active" : "Pending");
            }

            if ("STUDENT".equals(role)) {
                jdbc.update(
                    "INSERT INTO student_profiles (user_id, qualification, skills_json) VALUES (?, ?, ?)",
                    id,
                    user.getQualification(),
                    skillsJson);
            } else if ("TUTOR".equals(role)) {
                jdbc.update(
                    "INSERT INTO tutor_profiles (user_id, qualification, specialization, experience_years, skills_json) VALUES (?, ?, ?, ?, ?)",
                    id,
                    user.getQualification(),
                    user.getSpecialization(),
                    user.getExperience(),
                    skillsJson);
            }
        } catch (DuplicateKeyException ex) {
            throw new IllegalArgumentException("An account already exists with this email or username.", ex);
        }

        return getUserById(id).orElseThrow(() -> new IllegalStateException("The created account could not be loaded."));
    }

    @Transactional
    public User registerIndependentStudentForTutor(User student, String tutorId) {
        Integer tutorExists = jdbc.queryForObject(
            """
            SELECT COUNT(*) FROM users u
              JOIN user_roles ur ON ur.user_id = u.id
              JOIN roles r ON r.id = ur.role_id
             WHERE u.id = ? AND u.institute_code = 'INDEPENDENT'
               AND u.status = 'Active' AND r.code = 'TUTOR'
            """,
            Integer.class,
            tutorId);
        if (tutorExists == null || tutorExists == 0) {
            throw new IllegalArgumentException("Only an active independent tutor can create these students.");
        }
        student.setRole("STUDENT");
        student.setInstituteId("INDEPENDENT");
        User created = registerUser(student);
        jdbc.update(
            "INSERT INTO individual_tutor_students (tutor_id, student_id) VALUES (?, ?)",
            tutorId,
            created.getId());
        return created;
    }

    public List<String> getIndependentStudentIdsForTutor(String tutorId) {
        return jdbc.query(
            "SELECT student_id FROM individual_tutor_students WHERE tutor_id = ? ORDER BY created_at",
            (rs, row) -> rs.getString("student_id"),
            tutorId);
    }

    public List<User> getAllUsers() {
        return jdbc.query(USER_SELECT, this::mapUser);
    }

    public User updateUserStatus(String userId, String status) {
        int updated = jdbc.update("UPDATE users SET status = ? WHERE id = ?", status, userId);
        if (updated == 0) return null;
        return getUserById(userId).orElse(null);
    }

    @Transactional
    public void changePassword(String userId, String currentPassword, String newPassword) {
        validateNewPassword(newPassword);
        User user = getUserById(userId)
                .orElseThrow(() -> new IllegalArgumentException("Account not found."));
        if (user.getPassword() == null || !passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new IllegalArgumentException("Current password is incorrect.");
        }
        updatePasswordHash(userId, newPassword);
    }

    @Transactional
    public void resetPassword(String userId, String newPassword) {
        validateNewPassword(newPassword);
        if (jdbc.update("UPDATE users SET password_hash = ? WHERE id = ?",
                passwordEncoder.encode(newPassword), userId) == 0) {
            throw new IllegalArgumentException("Account not found.");
        }
    }

    private void updatePasswordHash(String userId, String newPassword) {
        jdbc.update("UPDATE users SET password_hash = ? WHERE id = ?",
                passwordEncoder.encode(newPassword), userId);
    }

    private void validateNewPassword(String password) {
        if (password == null || password.length() < 8) {
            throw new IllegalArgumentException("Password must be at least 8 characters long.");
        }
    }

    private boolean instituteExists(String instituteCode) {
        Integer count = jdbc.queryForObject(
            "SELECT COUNT(*) FROM institutes WHERE code = ?",
            Integer.class,
            instituteCode);
        return count != null && count > 0;
    }

    private String resolveUsername(String requestedUsername, String email) {
        String base = requestedUsername == null || requestedUsername.isBlank()
            ? email.substring(0, email.indexOf('@'))
            : requestedUsername.trim();
        String candidate = base;
        int suffix = 2;
        while (existsByUsername(candidate)) candidate = base + suffix++;
        return candidate;
    }

    private String serializeSkills(List<String> skills) {
        try {
            return skills == null ? "[]" : objectMapper.writeValueAsString(skills);
        } catch (JsonProcessingException ex) {
            throw new IllegalArgumentException("Skills could not be stored.", ex);
        }
    }

    private User mapUser(ResultSet rs, int rowNum) throws SQLException {
        User user = new User();
        user.setId(rs.getString("id"));
        user.setInstituteId(rs.getString("institute_code"));
        user.setRole(rs.getString("role"));
        user.setFirstName(rs.getString("first_name"));
        user.setLastName(rs.getString("last_name"));
        user.setEmail(rs.getString("email"));
        String mobile = rs.getString("mobile");
        user.setMobile(mobile == null ? "" : mobile);
        user.setUsername(rs.getString("username"));
        user.setPassword(rs.getString("password_hash"));
        user.setAvatar(rs.getString("avatar_url"));
        user.setStatus(rs.getString("status"));
        user.setBatch(rs.getString("batch_name"));
        user.setQualification(rs.getString("qualification"));
        user.setSpecialization(rs.getString("specialization"));
        user.setExperience(rs.getString("experience"));
        String skills = rs.getString("skills_json");
        if (skills != null && !skills.isBlank()) {
            try {
                user.setSkills(objectMapper.readValue(skills, new TypeReference<>() {}));
            } catch (JsonProcessingException ex) {
                throw new IllegalStateException("Stored user skills are invalid JSON.", ex);
            }
        }
        return user;
    }
}
