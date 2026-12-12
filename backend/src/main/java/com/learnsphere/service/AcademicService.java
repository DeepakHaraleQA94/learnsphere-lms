package com.learnsphere.service;

import com.learnsphere.model.User;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class AcademicService {
    private final JdbcTemplate jdbc;

    public AcademicService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<BatchView> getBatches(String tenantId, User actor) {
        String query = """
            SELECT b.id, i.code AS institute_id, b.name, b.academic_year_label AS academic_year,
                   COALESCE(c.name, '') AS assigned_course,
                   COALESCE(CONCAT(t.first_name, ' ', t.last_name), '') AS assigned_tutor,
                   (SELECT COUNT(*) FROM student_academic_details sd WHERE sd.batch_id = b.id) AS student_count,
                   b.status
              FROM batches b
              JOIN institutes i ON i.id = b.institute_id
              LEFT JOIN course_offerings o ON o.batch_id = b.id
              LEFT JOIN courses c ON c.id = o.course_id
              LEFT JOIN faculty_assignments fa ON fa.course_offering_id = o.id
              LEFT JOIN users t ON t.id = fa.tutor_id
            """;
        if ("TUTOR".equalsIgnoreCase(actor.getRole()) &&
                "INDEPENDENT".equalsIgnoreCase(actor.getInstituteId()) &&
                "INDEPENDENT".equalsIgnoreCase(tenantId)) {
            return jdbc.query(
                query + " WHERE i.code = ? AND b.owner_tutor_id = ? ORDER BY b.name",
                (rs, row) -> new BatchView(
                    rs.getString("id"), rs.getString("institute_id"), rs.getString("name"),
                    rs.getString("academic_year"), rs.getString("assigned_course"),
                    rs.getString("assigned_tutor"), rs.getInt("student_count"), rs.getString("status")),
                tenantId,
                actor.getId());
        }
        return "SUPER_ADMIN".equalsIgnoreCase(actor.getRole()) && "SYSTEM".equalsIgnoreCase(tenantId)
            ? jdbc.query(query + " ORDER BY b.name", (rs, row) -> new BatchView(
                rs.getString("id"), rs.getString("institute_id"), rs.getString("name"),
                rs.getString("academic_year"), rs.getString("assigned_course"),
                rs.getString("assigned_tutor"), rs.getInt("student_count"), rs.getString("status")))
            : jdbc.query(query + " WHERE i.code = ? ORDER BY b.name", (rs, row) -> new BatchView(
                rs.getString("id"), rs.getString("institute_id"), rs.getString("name"),
                rs.getString("academic_year"), rs.getString("assigned_course"),
                rs.getString("assigned_tutor"), rs.getInt("student_count"), rs.getString("status")), tenantId);
    }

    @Transactional
    public BatchView createBatch(String tenantId, User actor, CreateBatchRequest request) {
        boolean individualTutor = isIndependentTutor(actor, tenantId);
        if (!individualTutor) requireInstituteAdmin(actor, tenantId);
        if (request == null || request.name() == null || request.name().isBlank()) {
            throw badRequest("Batch name is required.");
        }
        List<String> studentIds = request.studentIds() == null
            ? List.of()
            : request.studentIds().stream().distinct().toList();
        if (studentIds.isEmpty()) throw badRequest("Select at least one student for the batch.");

        String instituteDbId = jdbc.query(
            "SELECT id FROM institutes WHERE code = ? AND status = 'Active'",
            rs -> rs.next() ? rs.getString("id") : null,
            tenantId);
        if (instituteDbId == null) throw badRequest("The institute is not active.");

        String tutorId = individualTutor ? actor.getId() : request.tutorId();
        String courseSql = individualTutor
            ? """
            SELECT c.id AS course_id, u.id AS tutor_id
              FROM courses c
              JOIN users u ON u.id = ?
              JOIN user_roles ur ON ur.user_id = u.id
              JOIN roles r ON r.id = ur.role_id
             WHERE c.id = ? AND c.institute_id = 'INDEPENDENT'
               AND c.owner_context = 'INDEPENDENT' AND c.owner_user_id = u.id
               AND c.status = 'Active' AND r.code = 'TUTOR'
               AND u.institute_code = 'INDEPENDENT' AND u.status = 'Active'
            """
            : """
            SELECT c.id AS course_id, u.id AS tutor_id
              FROM courses c
              JOIN users u ON u.id = ?
              JOIN user_roles ur ON ur.user_id = u.id
              JOIN roles r ON r.id = ur.role_id
             WHERE c.id = ? AND c.institute_id = ? AND c.status = 'Active'
               AND r.code = 'TUTOR' AND u.institute_code = ? AND u.status = 'Active'
            """;
        CourseAssignment assignment = individualTutor
            ? jdbc.query(
                courseSql,
                rs -> rs.next() ? new CourseAssignment(rs.getString("course_id"), rs.getString("tutor_id")) : null,
                actor.getId(),
                request.courseId())
            : jdbc.query(
                courseSql,
                rs -> rs.next() ? new CourseAssignment(rs.getString("course_id"), rs.getString("tutor_id")) : null,
                tutorId,
                request.courseId(),
                tenantId,
                tenantId);
        if (assignment == null) throw badRequest("Choose an active course and tutor in this institute.");

        Integer duplicate = individualTutor
            ? jdbc.queryForObject(
                """
                SELECT COUNT(*) FROM batches
                 WHERE institute_id = ? AND owner_tutor_id = ? AND LOWER(name) = LOWER(?)
                """,
                Integer.class,
                instituteDbId,
                actor.getId(),
                request.name().trim())
            : jdbc.queryForObject(
                "SELECT COUNT(*) FROM batches WHERE institute_id = ? AND LOWER(name) = LOWER(?)",
                Integer.class,
                instituteDbId,
                request.name().trim());
        if (duplicate != null && duplicate > 0) throw badRequest("A batch with this name already exists.");

        for (String studentId : studentIds) {
            Integer activeStudent = individualTutor
                ? jdbc.queryForObject(
                    """
                    SELECT COUNT(*) FROM users u
                      JOIN user_roles ur ON ur.user_id = u.id
                      JOIN roles r ON r.id = ur.role_id
                      JOIN individual_tutor_students its ON its.student_id = u.id
                     WHERE u.id = ? AND its.tutor_id = ? AND u.institute_code = 'INDEPENDENT'
                       AND u.status = 'Active' AND r.code = 'STUDENT'
                    """,
                    Integer.class,
                    studentId,
                    actor.getId())
                : jdbc.queryForObject(
                    """
                SELECT COUNT(*) FROM users u
                  JOIN user_roles ur ON ur.user_id = u.id
                  JOIN roles r ON r.id = ur.role_id
                 WHERE u.id = ? AND u.institute_code = ? AND u.status = 'Active' AND r.code = 'STUDENT'
                    """,
                    Integer.class,
                    studentId,
                    tenantId);
            if (activeStudent == null || activeStudent == 0) {
                throw badRequest("Every selected student must be active in this institute.");
            }
        }

        String batchId = UUID.randomUUID().toString();
        jdbc.update(
            """
            INSERT INTO batches (id, institute_id, owner_tutor_id, academic_year_label, name, status)
            VALUES (?, ?, ?, ?, ?, 'Active')
            """,
            batchId,
            instituteDbId,
            individualTutor ? actor.getId() : null,
            request.academicYear() == null ? "" : request.academicYear().trim(),
            request.name().trim());
        String offeringId = UUID.randomUUID().toString();
        jdbc.update(
            "INSERT INTO course_offerings (id, course_id, institute_id, batch_id) VALUES (?, ?, ?, ?)",
            offeringId,
            assignment.courseId(),
            tenantId,
            batchId);
        jdbc.update(
            "INSERT INTO faculty_assignments (id, course_offering_id, tutor_id) VALUES (?, ?, ?)",
            UUID.randomUUID().toString(),
            offeringId,
            assignment.tutorId());

        for (String studentId : studentIds) persistStudentAssignment(tenantId, actor, batchId, studentId);
        return getBatch(tenantId, actor, batchId);
    }

    @Transactional
    public BatchView assignStudent(String tenantId, User actor, String batchId, String studentId) {
        boolean individualTutor = isIndependentTutor(actor, tenantId);
        if (!individualTutor) requireInstituteAdmin(actor, tenantId);
        persistStudentAssignment(tenantId, actor, batchId, studentId);
        return getBatch(tenantId, actor, batchId);
    }

    public List<String> getEnrollments(User student) {
        requireStudent(student);
        return jdbc.query(
            """
            SELECT DISTINCT o.course_id
              FROM enrollments e
              JOIN course_offerings o ON o.id = e.course_offering_id
             WHERE e.student_id = ?
             ORDER BY o.course_id
            """,
            (rs, row) -> rs.getString("course_id"),
            student.getId());
    }

    @Transactional
    public List<String> enroll(User student, String courseId) {
        requireStudent(student);
        String tenantId = student.getInstituteId().trim().toUpperCase(Locale.ROOT);
        String allowedScope = jdbc.query(
            "SELECT institute_id FROM courses WHERE id = ? AND status = 'Active'",
            rs -> rs.next() ? rs.getString("institute_id") : null,
            courseId);
        if (allowedScope == null || !(allowedScope.equalsIgnoreCase(tenantId) ||
                "SYSTEM".equalsIgnoreCase(allowedScope) || "INDEPENDENT".equalsIgnoreCase(allowedScope))) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found in your learning workspace.");
        }
        String offeringId = jdbc.query(
            "SELECT id FROM course_offerings WHERE course_id = ? AND batch_id IS NULL ORDER BY id LIMIT 1",
            rs -> rs.next() ? rs.getString("id") : null,
            courseId);
        if (offeringId == null) {
            offeringId = UUID.randomUUID().toString();
            jdbc.update(
                "INSERT INTO course_offerings (id, course_id, institute_id) VALUES (?, ?, ?)",
                offeringId,
                courseId,
                allowedScope);
        }
        Integer exists = jdbc.queryForObject(
            "SELECT COUNT(*) FROM enrollments WHERE course_offering_id = ? AND student_id = ?",
            Integer.class,
            offeringId,
            student.getId());
        if (exists == null || exists == 0) {
            jdbc.update(
                "INSERT INTO enrollments (id, course_offering_id, student_id, institute_id) VALUES (?, ?, ?, ?)",
                UUID.randomUUID().toString(),
                offeringId,
                student.getId(),
                tenantId);
        }
        return getEnrollments(student);
    }

    public List<CourseProgressView> getCourseProgress(User student) {
        requireStudent(student);
        return jdbc.query(
            "SELECT course_id, module_name FROM course_module_progress WHERE student_id = ? ORDER BY course_id, module_name",
            (rs, row) -> new CourseProgressView(rs.getString("course_id"), rs.getString("module_name")),
            student.getId());
    }

    @Transactional
    public List<CourseProgressView> setModuleCompletion(User student, String courseId, String moduleName, boolean completed) {
        requireStudent(student);
        Integer enrolled = jdbc.queryForObject(
            """
            SELECT COUNT(*) FROM enrollments e
              JOIN course_offerings o ON o.id = e.course_offering_id
             WHERE e.student_id = ? AND o.course_id = ?
            """,
            Integer.class,
            student.getId(),
            courseId);
        if (enrolled == null || enrolled == 0) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Enroll in this course before changing progress.");
        }
        Integer moduleExists = jdbc.queryForObject(
            "SELECT COUNT(*) FROM course_modules WHERE course_id = ? AND title = ?",
            Integer.class,
            courseId,
            moduleName);
        if (moduleExists == null || moduleExists == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Course module not found.");
        }
        if (completed) {
            Integer alreadyComplete = jdbc.queryForObject(
                "SELECT COUNT(*) FROM course_module_progress WHERE student_id = ? AND course_id = ? AND module_name = ?",
                Integer.class,
                student.getId(),
                courseId,
                moduleName);
            if (alreadyComplete == null || alreadyComplete == 0) {
                jdbc.update(
                    "INSERT INTO course_module_progress (student_id, course_id, module_name) VALUES (?, ?, ?)",
                    student.getId(),
                    courseId,
                    moduleName);
            }
        } else {
            jdbc.update(
                "DELETE FROM course_module_progress WHERE student_id = ? AND course_id = ? AND module_name = ?",
                student.getId(),
                courseId,
                moduleName);
        }
        return getCourseProgress(student);
    }

    private void persistStudentAssignment(String tenantId, User actor, String batchId, String studentId) {
        boolean individualTutor = isIndependentTutor(actor, tenantId);
        String batchSql = individualTutor
            ? """
              SELECT b.id FROM batches b JOIN institutes i ON i.id = b.institute_id
               WHERE b.id = ? AND i.code = ? AND b.owner_tutor_id = ? AND b.status = 'Active'
              """
            : """
              SELECT b.id FROM batches b JOIN institutes i ON i.id = b.institute_id
               WHERE b.id = ? AND i.code = ? AND b.status = 'Active'
              """;
        String batchDbId = individualTutor
            ? jdbc.query(batchSql, rs -> rs.next() ? rs.getString("id") : null,
                batchId, tenantId, actor.getId())
            : jdbc.query(batchSql, rs -> rs.next() ? rs.getString("id") : null, batchId, tenantId);
        if (batchDbId == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Batch not found in this institute.");
        Integer studentExists = individualTutor
            ? jdbc.queryForObject(
                """
                SELECT COUNT(*) FROM users u
                  JOIN user_roles ur ON ur.user_id = u.id
                  JOIN roles r ON r.id = ur.role_id
                  JOIN individual_tutor_students its ON its.student_id = u.id
                 WHERE u.id = ? AND its.tutor_id = ? AND u.institute_code = 'INDEPENDENT'
                   AND u.status = 'Active' AND r.code = 'STUDENT'
                """,
                Integer.class,
                studentId,
                actor.getId())
            : jdbc.queryForObject(
                """
            SELECT COUNT(*) FROM users u
              JOIN user_roles ur ON ur.user_id = u.id
              JOIN roles r ON r.id = ur.role_id
             WHERE u.id = ? AND u.institute_code = ? AND u.status = 'Active' AND r.code = 'STUDENT'
                """,
                Integer.class,
                studentId,
                tenantId);
        if (studentExists == null || studentExists == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Active student not found in this institute.");
        }
        String existingId = jdbc.query(
            "SELECT id FROM student_academic_details WHERE user_id = ? AND institute_id = ? ORDER BY id LIMIT 1",
            rs -> rs.next() ? rs.getString("id") : null,
            studentId,
            tenantId);
        if (existingId == null) {
            jdbc.update(
                "INSERT INTO student_academic_details (id, user_id, institute_id, batch_id) VALUES (?, ?, ?, ?)",
                UUID.randomUUID().toString(),
                studentId,
                tenantId,
                batchDbId);
        } else {
            jdbc.update("UPDATE student_academic_details SET batch_id = ? WHERE id = ?", batchDbId, existingId);
        }
    }

    private BatchView getBatch(String tenantId, User actor, String batchId) {
        boolean individualTutor = isIndependentTutor(actor, tenantId);
        String batchSql = """
            SELECT b.id, i.code AS institute_id, b.name, b.academic_year_label AS academic_year,
                   COALESCE(c.name, '') AS assigned_course,
                   COALESCE(CONCAT(t.first_name, ' ', t.last_name), '') AS assigned_tutor,
                   (SELECT COUNT(*) FROM student_academic_details sd WHERE sd.batch_id = b.id) AS student_count,
                   b.status
              FROM batches b
              JOIN institutes i ON i.id = b.institute_id
              LEFT JOIN course_offerings o ON o.batch_id = b.id
              LEFT JOIN courses c ON c.id = o.course_id
              LEFT JOIN faculty_assignments fa ON fa.course_offering_id = o.id
              LEFT JOIN users t ON t.id = fa.tutor_id
            """;
        String ownerFilter = individualTutor ? " AND b.owner_tutor_id = ?" : "";
        List<BatchView> batches = individualTutor
            ? jdbc.query(
                batchSql + " WHERE i.code = ? AND b.id = ?" + ownerFilter,
                (rs, row) -> new BatchView(
                    rs.getString("id"), rs.getString("institute_id"), rs.getString("name"),
                    rs.getString("academic_year"), rs.getString("assigned_course"),
                    rs.getString("assigned_tutor"), rs.getInt("student_count"), rs.getString("status")),
                tenantId,
                batchId,
                actor.getId())
            : jdbc.query(
                batchSql + " WHERE i.code = ? AND b.id = ?",
                (rs, row) -> new BatchView(
                    rs.getString("id"), rs.getString("institute_id"), rs.getString("name"),
                    rs.getString("academic_year"), rs.getString("assigned_course"),
                    rs.getString("assigned_tutor"), rs.getInt("student_count"), rs.getString("status")),
                tenantId,
                batchId);
        if (batches.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Batch not found.");
        return batches.get(0);
    }

    private void requireStudent(User user) {
        if (!"STUDENT".equalsIgnoreCase(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only students can manage course enrollment and progress.");
        }
    }

    private void requireInstituteAdmin(User actor, String tenantId) {
        if (!"INSTITUTE_ADMIN".equalsIgnoreCase(actor.getRole()) ||
                !actor.getInstituteId().equalsIgnoreCase(tenantId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only this institute's administrator can manage batches.");
        }
    }

    private boolean isIndependentTutor(User actor, String tenantId) {
        return "TUTOR".equalsIgnoreCase(actor.getRole())
            && "INDEPENDENT".equalsIgnoreCase(actor.getInstituteId())
            && "INDEPENDENT".equalsIgnoreCase(tenantId);
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private record CourseAssignment(String courseId, String tutorId) {}
    public record BatchView(String id, String instituteId, String name, String academicYear,
                            String assignedCourse, String assignedTutor, int studentCount, String status) {}
    public record CreateBatchRequest(String name, String academicYear, String courseId,
                                     String tutorId, List<String> studentIds) {}
    public record CourseProgressView(String courseId, String moduleName) {}
}
