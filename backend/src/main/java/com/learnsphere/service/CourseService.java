package com.learnsphere.service;

import com.learnsphere.model.Course;
import com.learnsphere.model.StudyMaterial;
import com.learnsphere.model.User;
import com.learnsphere.security.TenantContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class CourseService {
    private static final String COURSE_SELECT = """
        SELECT c.*,
               CONCAT(u.first_name, ' ', u.last_name) AS tutor_name,
               (SELECT COUNT(*) FROM enrollments e
                 JOIN course_offerings o ON o.id = e.course_offering_id
                WHERE o.course_id = c.id) AS enrolled_students_count
          FROM courses c
          LEFT JOIN users u ON u.id = c.owner_user_id
        """;

    private final JdbcTemplate jdbc;

    public CourseService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Course> getCoursesForTenant() {
        String tenantId = TenantContext.getTenantId();
        List<Course> courses;
        if (tenantId == null || tenantId.isBlank() || "SYSTEM".equalsIgnoreCase(tenantId)) {
            courses = jdbc.query(COURSE_SELECT + " ORDER BY c.name", this::mapCourse);
        } else {
            courses = jdbc.query(
                COURSE_SELECT + " WHERE c.institute_id = ? OR c.institute_id IS NULL ORDER BY c.name",
                this::mapCourse,
                tenantId.trim().toUpperCase(Locale.ROOT));
        }
        for (Course course : courses) {
            course.setModules(jdbc.query(
                "SELECT title FROM course_modules WHERE course_id = ? ORDER BY module_order",
                (rs, rowNum) -> rs.getString("title"),
                course.getId()));
        }
        return courses;
    }

    @Transactional
    public Course addCourse(Course course) {
        if (course == null || course.getName() == null || course.getName().isBlank()) {
            throw new IllegalArgumentException("Course name is required.");
        }
        if (course.getId() == null || course.getId().isBlank()) {
            course.setId(UUID.randomUUID().toString());
        }
        String instituteId = course.getInstituteId();
        if (instituteId == null || instituteId.isBlank()) {
            instituteId = TenantContext.getTenantId();
        }
        if (instituteId != null && !instituteId.isBlank()) {
            instituteId = instituteId.trim().toUpperCase(Locale.ROOT);
        }
        course.setInstituteId(instituteId);
        if (course.getCode() == null || course.getCode().isBlank()) {
            course.setCode("CRS-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT));
        }
        if (course.getStatus() == null || course.getStatus().isBlank()) {
            course.setStatus("Active");
        }
        if (course.getModules() == null) course.setModules(new ArrayList<>());
        String ownerContext = "SYSTEM".equalsIgnoreCase(instituteId)
            ? "PLATFORM"
            : "INDEPENDENT".equalsIgnoreCase(instituteId) ? "INDEPENDENT" : "INSTITUTE";
        Integer existingCourse = jdbc.queryForObject(
            "SELECT COUNT(*) FROM courses WHERE id = ?",
            Integer.class,
            course.getId());
        if (existingCourse != null && existingCourse > 0 &&
                !"SYSTEM".equalsIgnoreCase(TenantContext.getTenantId()) &&
                !existsInTenant(course.getId(), instituteId)) {
            throw new IllegalArgumentException("The selected course is not in this institute.");
        }

        int updated = jdbc.update(
            """
            UPDATE courses
               SET institute_id = ?, owner_context = ?, owner_user_id = ?, code = ?, name = ?,
                   description = ?, category = ?, duration = ?, level = ?, thumbnail_url = ?, status = ?
             WHERE id = ?
            """,
            instituteId,
            ownerContext,
            course.getTutorId(),
            course.getCode(),
            course.getName().trim(),
            course.getDescription(),
            course.getCategory(),
            course.getDuration(),
            course.getLevel(),
            course.getThumbnail(),
            course.getStatus(),
            course.getId());
        if (updated == 0) {
            jdbc.update(
                """
                INSERT INTO courses
                    (id, institute_id, owner_context, owner_user_id, code, name, description,
                     category, duration, level, thumbnail_url, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                course.getId(),
                instituteId,
                ownerContext,
                course.getTutorId(),
                course.getCode(),
                course.getName().trim(),
                course.getDescription(),
                course.getCategory(),
                course.getDuration(),
                course.getLevel(),
                course.getThumbnail(),
                course.getStatus());
        }
        jdbc.update("DELETE FROM course_modules WHERE course_id = ?", course.getId());
        for (int index = 0; index < course.getModules().size(); index++) {
            jdbc.update(
                "INSERT INTO course_modules (id, course_id, module_order, title) VALUES (?, ?, ?, ?)",
                UUID.randomUUID().toString(),
                course.getId(),
                index,
                course.getModules().get(index));
        }
        Integer defaultOfferingCount = jdbc.queryForObject(
            "SELECT COUNT(*) FROM course_offerings WHERE course_id = ? AND batch_id IS NULL",
            Integer.class,
            course.getId());
        if (defaultOfferingCount == null || defaultOfferingCount == 0) {
            jdbc.update(
                "INSERT INTO course_offerings (id, course_id, institute_id) VALUES (?, ?, ?)",
                UUID.randomUUID().toString(),
                course.getId(),
                instituteId);
        }
        return getCourseById(course.getId());
    }

    private boolean existsInTenant(String courseId, String instituteId) {
        Integer count = jdbc.queryForObject(
            "SELECT COUNT(*) FROM courses WHERE id = ? AND institute_id = ?",
            Integer.class,
            courseId,
            instituteId);
        return count != null && count > 0;
    }

    public List<StudyMaterial> getMaterialsForTenant(User actor) {
        String tenantId = TenantContext.getTenantId();
        if (actor != null && "STUDENT".equalsIgnoreCase(actor.getRole())) {
            return jdbc.query(
                """
                SELECT sm.*
                  FROM study_materials sm
                 WHERE sm.institute_code = ?
                   AND (
                       sm.batch_name IS NULL OR sm.batch_name = ''
                       OR EXISTS (
                           SELECT 1
                             FROM student_academic_details sd
                             JOIN batches b ON b.id = sd.batch_id
                            WHERE sd.user_id = ?
                              AND sd.institute_id = (SELECT id FROM institutes WHERE code = ?)
                              AND b.name = sm.batch_name
                       )
                   )
                   AND (
                       EXISTS (
                           SELECT 1
                             FROM enrollments e
                             JOIN course_offerings o ON o.id = e.course_offering_id
                            WHERE e.student_id = ? AND o.course_id = sm.course_id
                       )
                       OR EXISTS (
                           SELECT 1
                             FROM student_academic_details sd
                             JOIN course_offerings o ON o.batch_id = sd.batch_id
                            WHERE sd.user_id = ?
                              AND sd.institute_id = (SELECT id FROM institutes WHERE code = ?)
                              AND o.course_id = sm.course_id
                       )
                   )
                 ORDER BY sm.created_at DESC
                """,
                this::mapMaterial,
                tenantId.trim().toUpperCase(Locale.ROOT),
                actor.getId(),
                tenantId.trim().toUpperCase(Locale.ROOT),
                actor.getId(),
                actor.getId(),
                tenantId.trim().toUpperCase(Locale.ROOT));
        }
        if (tenantId == null || tenantId.isBlank() || "SYSTEM".equalsIgnoreCase(tenantId)) {
            return jdbc.query("SELECT * FROM study_materials ORDER BY created_at DESC", this::mapMaterial);
        }
        return jdbc.query(
            "SELECT * FROM study_materials WHERE institute_code = ? ORDER BY created_at DESC",
            this::mapMaterial,
            tenantId.trim().toUpperCase(Locale.ROOT));
    }

    @Transactional
    public StudyMaterial addMaterial(StudyMaterial material) {
        if (material == null || material.getCourseId() == null || material.getCourseId().isBlank()) {
            throw new IllegalArgumentException("A course is required for study material.");
        }
        if (material.getId() == null || material.getId().isBlank()) {
            material.setId(UUID.randomUUID().toString());
        }
        if (material.getInstituteId() == null || material.getInstituteId().isBlank()) {
            material.setInstituteId(TenantContext.getTenantId());
        }
        if (material.getInstituteId() == null || material.getInstituteId().isBlank()) {
            throw new IllegalArgumentException("An institute context is required for study material.");
        }
        String instituteCode = material.getInstituteId().trim().toUpperCase(Locale.ROOT);
        if (!instituteCode.equalsIgnoreCase(TenantContext.getTenantId())) {
            throw new IllegalArgumentException("The material must belong to the active institute.");
        }
        Integer courseCount = jdbc.queryForObject(
            "SELECT COUNT(*) FROM courses WHERE id = ? AND institute_id = ?",
            Integer.class,
            material.getCourseId(),
            instituteCode);
        if (courseCount == null || courseCount == 0) {
            throw new IllegalArgumentException("Choose a course in the active institute.");
        }
        String fileUrl = material.getFileUrl() == null ? "" : material.getFileUrl().trim();
        try {
            URI resourceUri = URI.create(fileUrl);
            if (!"https".equalsIgnoreCase(resourceUri.getScheme()) || resourceUri.getHost() == null ||
                    fileUrl.length() > 2048) {
                throw new IllegalArgumentException("Study material must use a valid HTTPS link.");
            }
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Study material must use a valid HTTPS link.", ex);
        }
        String batchName = material.getBatch() == null ? null : material.getBatch().trim();
        if (batchName != null && !batchName.isEmpty()) {
            Integer batchCount = jdbc.queryForObject(
                """
                SELECT COUNT(*)
                  FROM batches b
                  JOIN institutes i ON i.id = b.institute_id
                  JOIN course_offerings o ON o.batch_id = b.id
                 WHERE b.name = ? AND b.status = 'Active'
                   AND i.code = ? AND o.course_id = ?
                """,
                Integer.class,
                batchName,
                instituteCode,
                material.getCourseId());
            if (batchCount == null || batchCount == 0) {
                throw new IllegalArgumentException("Choose an active batch assigned to the selected course.");
            }
        }
        jdbc.update(
            """
            INSERT INTO study_materials
                (id, institute_code, batch_name, course_id, module_name, topic_name, title,
                 file_type, file_url, file_size, created_by_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            material.getId(),
            instituteCode,
            batchName == null || batchName.isEmpty() ? null : batchName,
            material.getCourseId(),
            material.getModuleName(),
            material.getTopicName(),
            material.getTitle(),
            material.getFileType(),
            fileUrl,
            material.getSize() == null ? "" : material.getSize(),
            material.getCreatedById());
        return jdbc.queryForObject("SELECT * FROM study_materials WHERE id = ?", this::mapMaterial, material.getId());
    }

    private Course getCourseById(String id) {
        Course course = jdbc.queryForObject(COURSE_SELECT + " WHERE c.id = ?", this::mapCourse, id);
        course.setModules(jdbc.query(
            "SELECT title FROM course_modules WHERE course_id = ? ORDER BY module_order",
            (rs, rowNum) -> rs.getString("title"),
            course.getId()));
        return course;
    }

    private Course mapCourse(ResultSet rs, int rowNum) throws SQLException {
        Course course = new Course();
        course.setId(rs.getString("id"));
        course.setInstituteId(rs.getString("institute_id"));
        course.setCode(rs.getString("code"));
        course.setName(rs.getString("name"));
        course.setDescription(rs.getString("description"));
        course.setCategory(rs.getString("category"));
        course.setDuration(rs.getString("duration"));
        course.setLevel(rs.getString("level"));
        course.setTutorId(rs.getString("owner_user_id"));
        course.setTutorName(rs.getString("tutor_name"));
        course.setThumbnail(rs.getString("thumbnail_url"));
        course.setStatus(rs.getString("status"));
        course.setModules(new ArrayList<>());
        course.setEnrolledStudentsCount(rs.getInt("enrolled_students_count"));
        return course;
    }

    private StudyMaterial mapMaterial(ResultSet rs, int rowNum) throws SQLException {
        StudyMaterial material = new StudyMaterial();
        material.setId(rs.getString("id"));
        material.setInstituteId(rs.getString("institute_code"));
        material.setCourseId(rs.getString("course_id"));
        material.setBatch(rs.getString("batch_name"));
        material.setModuleName(rs.getString("module_name"));
        material.setTopicName(rs.getString("topic_name"));
        material.setTitle(rs.getString("title"));
        material.setFileType(rs.getString("file_type"));
        material.setFileUrl(rs.getString("file_url"));
        material.setSize(rs.getString("file_size"));
        material.setCreatedById(rs.getString("created_by_id"));
        Timestamp createdAt = rs.getTimestamp("created_at");
        material.setCreatedAt(createdAt == null ? null : createdAt.toInstant().toString());
        return material;
    }
}
