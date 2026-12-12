package com.learnsphere.service;

import com.learnsphere.model.Institute;
import com.learnsphere.model.InstituteProvisionResponse;
import com.learnsphere.model.User;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

@Service
public class InstituteService {
    private static final String INSTITUTE_SELECT = """
        SELECT i.id, i.name, i.code, i.type, i.email, i.mobile, i.city, i.state,
               i.admin_name, i.admin_email, i.plan, i.status, i.student_quota,
               i.tutor_quota, i.start_date, i.end_date,
               (SELECT COUNT(*) FROM users u JOIN user_roles ur ON ur.user_id = u.id
                  JOIN roles r ON r.id = ur.role_id
                 WHERE u.institute_code = i.code AND r.code = 'STUDENT') AS students_count,
               (SELECT COUNT(*) FROM users u JOIN user_roles ur ON ur.user_id = u.id
                  JOIN roles r ON r.id = ur.role_id
                 WHERE u.institute_code = i.code AND r.code = 'TUTOR') AS tutors_count,
               (SELECT COUNT(*) FROM courses c WHERE c.institute_id = i.code) AS courses_count
          FROM institutes i
        """;

    private final JdbcTemplate jdbc;
    private final UserService users;

    public InstituteService(JdbcTemplate jdbc, UserService users) {
        this.jdbc = jdbc;
        this.users = users;
    }

    public List<Institute> getAllInstitutes() {
        return jdbc.query(INSTITUTE_SELECT + " WHERE i.code <> 'INDEPENDENT' ORDER BY i.name", this::mapInstitute);
    }

    public Optional<Institute> getInstituteByCode(String code) {
        if (code == null || code.isBlank()) return Optional.empty();
        return jdbc.query(
            INSTITUTE_SELECT + " WHERE UPPER(i.code) = ? AND i.code <> 'INDEPENDENT'",
            this::mapInstitute,
            code.trim().toUpperCase(Locale.ROOT)).stream().findFirst();
    }

    @Transactional
    public Institute registerInstitute(Institute institute) {
        if (institute == null || institute.getName() == null || institute.getName().isBlank()) {
            throw new IllegalArgumentException("Institute name is required.");
        }
        String code = institute.getCode();
        if (code == null || code.isBlank()) {
            code = "INST-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        } else {
            code = code.trim().toUpperCase(Locale.ROOT);
        }
        String id = institute.getId() == null || institute.getId().isBlank()
            ? UUID.randomUUID().toString()
            : institute.getId();
        String status = institute.getStatus() == null || institute.getStatus().isBlank()
            ? "Pending"
            : institute.getStatus();
        LocalDate startDate = institute.getStartDate() == null ? LocalDate.now() : institute.getStartDate();
        LocalDate endDate = institute.getEndDate() == null ? startDate.plusYears(1) : institute.getEndDate();

        String instituteEmail = institute.getEmail() == null || institute.getEmail().isBlank()
            ? institute.getAdminEmail()
            : institute.getEmail().trim();
        String type = institute.getType() == null || institute.getType().isBlank()
            ? "Engineering & Technology"
            : institute.getType().trim();
        String mobile = institute.getMobile() == null ? "" : institute.getMobile().trim();
        String city = institute.getCity() == null || institute.getCity().isBlank()
            ? "Bengaluru"
            : institute.getCity().trim();
        String state = institute.getState() == null || institute.getState().isBlank()
            ? "Karnataka"
            : institute.getState().trim();

        try {
            jdbc.update(
                """
                INSERT INTO institutes
                    (id, code, name, type, email, mobile, city, state, admin_name,
                     admin_email, plan, student_quota, tutor_quota, status, start_date, end_date)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                id,
                code,
                institute.getName().trim(),
                type,
                instituteEmail,
                mobile,
                city,
                state,
                institute.getAdminName(),
                institute.getAdminEmail(),
                institute.getPlan() == null || institute.getPlan().isBlank() ? "Standard" : institute.getPlan(),
                institute.getStudentQuota() > 0 ? institute.getStudentQuota() : 1000,
                institute.getTutorQuota() > 0 ? institute.getTutorQuota() : 50,
                status,
                startDate,
                endDate);
            jdbc.update("INSERT INTO institute_settings (institute_id) VALUES (?)", id);
        } catch (DuplicateKeyException ex) {
            throw new IllegalArgumentException("An institute with this code already exists.", ex);
        }
        return getInstituteByCode(code).orElseThrow(
            () -> new IllegalStateException("The created institute could not be loaded."));
    }

    @Transactional
    public InstituteProvisionResponse provisionInstitute(
            Institute institute, String adminPassword, boolean pendingApproval, boolean discloseTemporaryPassword) {
        if (institute == null || institute.getAdminName() == null || institute.getAdminName().isBlank()) {
            throw new IllegalArgumentException("Institute administrator name is required.");
        }
        if (institute.getAdminEmail() == null || !institute.getAdminEmail().contains("@")) {
            throw new IllegalArgumentException("A valid institute administrator email is required.");
        }
        if (adminPassword == null || adminPassword.length() < 8) {
            throw new IllegalArgumentException("The initial administrator password must be at least 8 characters.");
        }

        institute.setStatus(pendingApproval ? "Pending" : "Active");
        Institute createdInstitute = registerInstitute(institute);

        String[] nameParts = institute.getAdminName().trim().split("\\s+", 2);
        User administrator = new User();
        administrator.setFirstName(nameParts[0]);
        administrator.setLastName(nameParts.length > 1 ? nameParts[1] : "");
        administrator.setEmail(institute.getAdminEmail().trim().toLowerCase(Locale.ROOT));
        administrator.setPassword(adminPassword);
        administrator.setRole("INSTITUTE_ADMIN");
        administrator.setInstituteId(createdInstitute.getCode());
        administrator.setMobile(institute.getMobile());
        administrator.setStatus(pendingApproval ? "Pending" : "Active");
        User createdAdmin = users.registerUser(administrator);

        return new InstituteProvisionResponse(
                createdInstitute,
                createdAdmin,
                createdAdmin.getUsername(),
                discloseTemporaryPassword ? adminPassword : null);
    }

    public Institute updateStatus(String code, String status) {
        if (code == null || status == null) return null;
        String normalizedStatus = status.trim();
        if (!List.of("Active", "Inactive", "Pending", "Suspended").contains(normalizedStatus)) {
            throw new IllegalArgumentException("Choose Active, Inactive, Pending, or Suspended.");
        }
        int updated = jdbc.update(
            "UPDATE institutes SET status = ? WHERE UPPER(code) = ?",
            normalizedStatus,
            code.trim().toUpperCase(Locale.ROOT));
        if (updated == 0) return null;
        jdbc.update(
            """
            UPDATE users u
            JOIN user_roles ur ON ur.user_id = u.id
            JOIN roles r ON r.id = ur.role_id
               SET u.status = ?
             WHERE UPPER(u.institute_code) = ? AND r.code = 'INSTITUTE_ADMIN'
            """,
            normalizedStatus,
            code.trim().toUpperCase(Locale.ROOT));
        return getInstituteByCode(code).orElse(null);
    }

    private Institute mapInstitute(ResultSet rs, int rowNum) throws SQLException {
        Institute institute = new Institute();
        institute.setId(rs.getString("id"));
        institute.setName(rs.getString("name"));
        institute.setCode(rs.getString("code"));
        institute.setType(rs.getString("type"));
        institute.setEmail(rs.getString("email"));
        institute.setMobile(rs.getString("mobile"));
        institute.setCity(rs.getString("city"));
        institute.setState(rs.getString("state"));
        institute.setAdminName(rs.getString("admin_name"));
        institute.setAdminEmail(rs.getString("admin_email"));
        institute.setPlan(rs.getString("plan"));
        institute.setStatus(rs.getString("status"));
        institute.setStudentQuota(rs.getInt("student_quota"));
        institute.setTutorQuota(rs.getInt("tutor_quota"));
        institute.setStartDate(rs.getDate("start_date") == null ? null : rs.getDate("start_date").toLocalDate());
        institute.setEndDate(rs.getDate("end_date") == null ? null : rs.getDate("end_date").toLocalDate());
        institute.setStudentsCount(rs.getInt("students_count"));
        institute.setTutorsCount(rs.getInt("tutors_count"));
        institute.setCoursesCount(rs.getInt("courses_count"));
        return institute;
    }
}
