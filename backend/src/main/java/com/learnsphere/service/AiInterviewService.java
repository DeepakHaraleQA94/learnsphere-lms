package com.learnsphere.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.learnsphere.model.AiInterviewSession;
import com.learnsphere.model.AiQuestion;
import com.learnsphere.model.User;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Service
public class AiInterviewService {
    private final JdbcTemplate jdbc;
    private final ObjectMapper objectMapper;

    public AiInterviewService(JdbcTemplate jdbc, ObjectMapper objectMapper) {
        this.jdbc = jdbc;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public AiInterviewSession saveSession(User actor, String tenantId, AiInterviewSession session) {
        requireStudent(actor);
        if (session == null || session.getId() == null || session.getId().isBlank() ||
                session.getTechnology() == null || session.getTechnology().isBlank() ||
                session.getInterviewType() == null || session.getInterviewType().isBlank() ||
                !List.of("In_Progress", "Completed").contains(session.getStatus()) ||
                session.getQuestions() == null || session.getQuestions().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The interview session is incomplete.");
        }
        for (AiQuestion question : session.getQuestions()) {
            if (question == null || question.getId() == null || question.getId().isBlank() ||
                    question.getQuestionText() == null || question.getQuestionText().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Every interview question needs an ID and prompt.");
            }
        }
        if (session.getInterviewMode() == null || session.getInterviewMode().isBlank()) {
            session.setInterviewMode("VOICE_AND_TEXT");
        }
        if (!List.of("VOICE_AND_TEXT", "TEXT_ONLY").contains(session.getInterviewMode())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a supported interview mode.");
        }
        if (session.getDurationMinutes() < 1 || session.getDurationMinutes() > 300 ||
                session.getTargetQuestionCount() < 1 || session.getTargetQuestionCount() > 50) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Interview duration or question count is invalid.");
        }

        session.setStudentId(actor.getId());
        session.setStudentName(displayName(actor));
        session.setInstituteId(tenantId);
        if (session.getJobRole() == null || session.getJobRole().isBlank()) {
            session.setJobRole(session.getTechnology() + " Developer");
        }
        if (session.getExperienceLevel() == null || session.getExperienceLevel().isBlank()) {
            session.setExperienceLevel("Fresher");
        }
        if (session.getStartedAt() == null || session.getStartedAt().isBlank()) {
            session.setStartedAt(Instant.now().toString());
        }

        String snapshot = serialize(session);
        Integer existing = jdbc.queryForObject(
            "SELECT COUNT(*) FROM interview_sessions WHERE id = ?",
            Integer.class,
            session.getId());
        if (existing != null && existing > 0) {
            Integer owned = jdbc.queryForObject(
                "SELECT COUNT(*) FROM interview_sessions WHERE id = ? AND student_id = ?",
                Integer.class,
                session.getId(),
                actor.getId());
            if (owned == null || owned == 0) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This interview belongs to another account.");
            }
            jdbc.update(
                """
                UPDATE interview_sessions
                   SET institute_id = ?, job_role = ?, technology = ?, experience_level = ?,
                       difficulty = ?, mode = ?, status = ?, session_data_json = ?
                 WHERE id = ? AND student_id = ?
                """,
                tenantId,
                session.getJobRole(),
                session.getTechnology(),
                session.getExperienceLevel(),
                session.getDifficulty(),
                session.getInterviewMode(),
                session.getStatus(),
                snapshot,
                session.getId(),
                actor.getId());
        } else {
            jdbc.update(
                """
                INSERT INTO interview_sessions
                    (id, institute_id, student_id, job_role, technology, experience_level,
                     difficulty, mode, status, started_at, session_data_json)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                session.getId(),
                tenantId,
                actor.getId(),
                session.getJobRole(),
                session.getTechnology(),
                session.getExperienceLevel(),
                session.getDifficulty(),
                session.getInterviewMode(),
                session.getStatus(),
                Timestamp.from(Instant.parse(session.getStartedAt())),
                snapshot);
        }
        return session;
    }

    public List<AiInterviewSession> getSessions(User actor) {
        requireStudent(actor);
        return jdbc.query(
            "SELECT session_data_json FROM interview_sessions WHERE student_id = ? ORDER BY started_at DESC",
            (rs, row) -> deserialize(rs.getString("session_data_json")),
            actor.getId());
    }

    public Optional<AiInterviewSession> getSession(User actor, String sessionId) {
        requireStudent(actor);
        return jdbc.query(
            "SELECT session_data_json FROM interview_sessions WHERE id = ? AND student_id = ?",
            (rs, row) -> deserialize(rs.getString("session_data_json")),
            sessionId,
            actor.getId()).stream().findFirst();
    }

    private AiInterviewSession deserialize(String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalStateException("Stored interview session data is empty.");
        }
        try {
            return objectMapper.readValue(value, AiInterviewSession.class);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Stored interview session data is invalid JSON.", ex);
        }
    }

    private String serialize(AiInterviewSession session) {
        try {
            return objectMapper.writeValueAsString(session);
        } catch (JsonProcessingException ex) {
            throw new IllegalArgumentException("Interview session could not be stored.", ex);
        }
    }

    private void requireStudent(User actor) {
        if (!"STUDENT".equalsIgnoreCase(actor.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only students can manage interview sessions.");
        }
    }

    private String displayName(User user) {
        return (user.getFirstName() + " " + user.getLastName()).trim();
    }
}
