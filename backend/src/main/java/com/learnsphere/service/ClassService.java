package com.learnsphere.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.learnsphere.model.OnlineClass;
import com.learnsphere.model.User;
import com.learnsphere.security.TenantContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class ClassService {
    private static final String CLASS_SELECT = """
        SELECT lc.id, lc.institute_id, lc.course_id, c.name AS course_name, lc.batch_id,
               lc.topic, lc.tutor_id, CONCAT(u.first_name, ' ', u.last_name) AS tutor_name,
               lc.scheduled_date, lc.start_time, lc.end_time, lc.duration_minutes,
               lc.meeting_provider, lc.meeting_link, lc.description, lc.status,
               lc.recording_url, lc.resources_json
          FROM live_classes lc
          JOIN courses c ON c.id = lc.course_id
          LEFT JOIN users u ON u.id = lc.tutor_id
        """;

    private final JdbcTemplate jdbc;
    private final ObjectMapper objectMapper;

    public ClassService(JdbcTemplate jdbc, ObjectMapper objectMapper) {
        this.jdbc = jdbc;
        this.objectMapper = objectMapper;
    }

    public List<OnlineClass> getClassesForTenant(User actor) {
        String tenantId = TenantContext.getTenantId();
        if (actor != null && "STUDENT".equalsIgnoreCase(actor.getRole())) {
            if (tenantId == null || tenantId.isBlank() || "SYSTEM".equalsIgnoreCase(tenantId)) {
                throw new IllegalStateException("An institute context is required to view scheduled classes.");
            }
            return jdbc.query(
                CLASS_SELECT + """
                 WHERE lc.institute_id = ?
                   AND (
                       lc.batch_id IS NULL OR lc.batch_id = '' OR lc.batch_id = 'All'
                       OR EXISTS (
                           SELECT 1
                             FROM student_academic_details sd
                             JOIN batches b ON b.id = sd.batch_id
                            WHERE sd.user_id = ?
                              AND sd.institute_id = (SELECT id FROM institutes WHERE code = ?)
                              AND b.name = lc.batch_id
                       )
                   )
                   AND (
                       EXISTS (
                           SELECT 1
                             FROM enrollments e
                             JOIN course_offerings o ON o.id = e.course_offering_id
                            WHERE e.student_id = ? AND o.course_id = lc.course_id
                       )
                       OR EXISTS (
                           SELECT 1
                             FROM student_academic_details sd
                             JOIN course_offerings o ON o.batch_id = sd.batch_id
                            WHERE sd.user_id = ?
                              AND sd.institute_id = (SELECT id FROM institutes WHERE code = ?)
                              AND o.course_id = lc.course_id
                       )
                   )
                 ORDER BY lc.scheduled_date, lc.start_time
                """,
                this::mapClass,
                tenantId.trim().toUpperCase(Locale.ROOT),
                actor.getId(),
                tenantId.trim().toUpperCase(Locale.ROOT),
                actor.getId(),
                actor.getId(),
                tenantId.trim().toUpperCase(Locale.ROOT));
        }
        if (tenantId == null || tenantId.isBlank() || "SYSTEM".equalsIgnoreCase(tenantId)) {
            return jdbc.query(CLASS_SELECT + " ORDER BY lc.scheduled_date, lc.start_time", this::mapClass);
        }
        return jdbc.query(
            CLASS_SELECT + " WHERE lc.institute_id = ? ORDER BY lc.scheduled_date, lc.start_time",
            this::mapClass,
            tenantId.trim().toUpperCase(Locale.ROOT));
    }

    @Transactional
    public OnlineClass scheduleClass(OnlineClass onlineClass) {
        if (onlineClass == null) throw new IllegalArgumentException("Class details are required.");
        if (onlineClass.getCourseId() == null || onlineClass.getCourseId().isBlank()) {
            if (onlineClass.getCourseName() == null || onlineClass.getCourseName().isBlank()) {
                throw new IllegalArgumentException("A course is required for a scheduled class.");
            }
            onlineClass.setCourseId(jdbc.query(
                "SELECT id FROM courses WHERE name = ? ORDER BY created_at LIMIT 1",
                rs -> rs.next() ? rs.getString(1) : null,
                onlineClass.getCourseName()));
        }
        if (onlineClass.getCourseId() == null) {
            throw new IllegalArgumentException("The selected course does not exist.");
        }
        if (onlineClass.getTutorId() == null || onlineClass.getTutorId().isBlank()) {
            throw new IllegalArgumentException("An instructor account is required for a scheduled class.");
        }
        if (onlineClass.getDate() == null || onlineClass.getDate().isBlank()) {
            throw new IllegalArgumentException("A scheduled date is required.");
        }
        if (onlineClass.getMeetingPlatform() == null || onlineClass.getMeetingPlatform().isBlank()) {
            throw new IllegalArgumentException("Choose a meeting provider.");
        }
        if (onlineClass.getId() == null || onlineClass.getId().isBlank()) {
            onlineClass.setId(UUID.randomUUID().toString());
        }
        if (onlineClass.getStatus() == null || onlineClass.getStatus().isBlank()) {
            onlineClass.setStatus("Scheduled");
        }
        String instituteId = onlineClass.getInstituteId();
        if (instituteId == null || instituteId.isBlank()) {
            instituteId = jdbc.query(
                "SELECT institute_id FROM courses WHERE id = ?",
                rs -> rs.next() ? rs.getString(1) : null,
                onlineClass.getCourseId());
        }
        if (instituteId == null || instituteId.isBlank()) {
            throw new IllegalArgumentException("An institute context is required for a scheduled class.");
        }
        String tenantId = TenantContext.getTenantId();
        if (tenantId == null || !instituteId.equalsIgnoreCase(tenantId)) {
            throw new IllegalArgumentException("The class must belong to the active institute.");
        }
        instituteId = instituteId.trim().toUpperCase(Locale.ROOT);
        Integer courseCount = jdbc.queryForObject(
            "SELECT COUNT(*) FROM courses WHERE id = ? AND institute_id = ?",
            Integer.class,
            onlineClass.getCourseId(),
            instituteId);
        if (courseCount == null || courseCount == 0) {
            throw new IllegalArgumentException("Choose a course in the active institute.");
        }
        String batchName = onlineClass.getBatch() == null ? null : onlineClass.getBatch().trim();
        if (batchName != null && !batchName.isEmpty() && !"All".equalsIgnoreCase(batchName)) {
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
                instituteId,
                onlineClass.getCourseId());
            if (batchCount == null || batchCount == 0) {
                throw new IllegalArgumentException("Choose an active batch assigned to the selected course.");
            }
        }
        LocalDate classDate;
        try {
            classDate = LocalDate.parse(onlineClass.getDate());
        } catch (RuntimeException ex) {
            throw new IllegalArgumentException("Scheduled date must use YYYY-MM-DD format.", ex);
        }
        try {
            jdbc.update(
                """
                INSERT INTO live_classes
                    (id, institute_id, course_id, batch_id, tutor_id, topic, scheduled_date,
                     start_time, end_time, duration_minutes, meeting_provider, meeting_link,
                     recording_url, description, resources_json, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                onlineClass.getId(),
                instituteId,
                onlineClass.getCourseId(),
                onlineClass.getBatch(),
                onlineClass.getTutorId(),
                onlineClass.getTopic(),
                classDate,
                onlineClass.getTime(),
                onlineClass.getEndTime(),
                onlineClass.getDurationMinutes(),
                onlineClass.getMeetingPlatform(),
                onlineClass.getMeetingLink() == null ? "" : onlineClass.getMeetingLink(),
                onlineClass.getRecordingUrl(),
                onlineClass.getDescription(),
                serializeResources(onlineClass.getResources()),
                onlineClass.getStatus());
        } catch (JsonProcessingException ex) {
            throw new IllegalArgumentException("Class resources could not be stored.", ex);
        }
        return getClassById(onlineClass.getId());
    }

    public OnlineClass updateStatus(String classId, String status) {
        if (status == null || !List.of("Scheduled", "Live", "Completed", "Cancelled", "Rescheduled").contains(status)) {
            throw new IllegalArgumentException("Choose a valid class status.");
        }
        String tenantId = TenantContext.getTenantId();
        if (tenantId == null || tenantId.isBlank()) {
            throw new IllegalStateException("An institute context is required to update a class.");
        }
        int updated = "SYSTEM".equalsIgnoreCase(tenantId)
            ? jdbc.update("UPDATE live_classes SET status = ? WHERE id = ?", status, classId)
            : jdbc.update(
                "UPDATE live_classes SET status = ? WHERE id = ? AND institute_id = ?",
                status,
                classId,
                tenantId.trim().toUpperCase(Locale.ROOT));
        return updated == 0 ? null : getClassById(classId);
    }

    private OnlineClass getClassById(String classId) {
        return jdbc.queryForObject(CLASS_SELECT + " WHERE lc.id = ?", this::mapClass, classId);
    }

    private String serializeResources(List<String> resources) throws JsonProcessingException {
        return objectMapper.writeValueAsString(resources == null ? List.of() : resources);
    }

    private OnlineClass mapClass(ResultSet rs, int rowNum) throws SQLException {
        OnlineClass liveClass = new OnlineClass();
        liveClass.setId(rs.getString("id"));
        liveClass.setInstituteId(rs.getString("institute_id"));
        liveClass.setCourseId(rs.getString("course_id"));
        liveClass.setCourseName(rs.getString("course_name"));
        liveClass.setBatch(rs.getString("batch_id"));
        liveClass.setTopic(rs.getString("topic"));
        liveClass.setTutorId(rs.getString("tutor_id"));
        liveClass.setTutorName(rs.getString("tutor_name"));
        liveClass.setDate(rs.getDate("scheduled_date").toLocalDate().toString());
        liveClass.setTime(rs.getString("start_time"));
        liveClass.setEndTime(rs.getString("end_time"));
        liveClass.setDurationMinutes(rs.getInt("duration_minutes"));
        liveClass.setMeetingPlatform(rs.getString("meeting_provider"));
        liveClass.setMeetingLink(rs.getString("meeting_link"));
        liveClass.setDescription(rs.getString("description"));
        liveClass.setStatus(rs.getString("status"));
        liveClass.setRecordingUrl(rs.getString("recording_url"));
        liveClass.setRecorded(liveClass.getRecordingUrl() != null && !liveClass.getRecordingUrl().isBlank());
        String resources = rs.getString("resources_json");
        if (resources == null || resources.isBlank()) {
            liveClass.setResources(new ArrayList<>());
        } else {
            try {
                liveClass.setResources(objectMapper.readValue(resources, new TypeReference<>() {}));
            } catch (JsonProcessingException ex) {
                throw new IllegalStateException("Stored class resources are invalid JSON.", ex);
            }
        }
        return liveClass;
    }
}
