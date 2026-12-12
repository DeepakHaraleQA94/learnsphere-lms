package com.learnsphere.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.learnsphere.model.Assignment;
import com.learnsphere.model.AssignmentSubmission;
import com.learnsphere.model.OnlineTest;
import com.learnsphere.model.TestQuestion;
import com.learnsphere.model.TestResult;
import com.learnsphere.security.TenantContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
public class AssessmentService {
    private static final String ASSIGNMENT_SELECT = """
        SELECT a.id, a.institute_id, a.course_id, a.batch_id, a.tutor_id, a.title,
               a.topic, a.description, a.instructions, a.submission_type, a.evaluation_method,
               a.late_policy, a.start_date, a.due_date, a.max_marks, a.attachment_url,
               c.name AS course_name
          FROM assignments a
          LEFT JOIN courses c ON c.id = a.course_id
        """;
    private static final String TEST_SELECT = """
          SELECT e.id, e.institute_id, e.course_id, e.batch_id, e.tutor_id, e.title,
                 e.category, e.technology, c.name AS course_name, e.duration_minutes,
               e.total_marks, e.passing_marks, e.start_time, e.end_time,
                 e.negative_marking, e.negative_mark_ratio, e.randomize_questions, e.results_published,
               (SELECT COUNT(*) FROM exam_questions eq WHERE eq.exam_id = e.id) AS total_questions
          FROM exams e
          LEFT JOIN courses c ON c.id = e.course_id
        """;

    private final JdbcTemplate jdbc;
    private final ObjectMapper objectMapper;

    public AssessmentService(JdbcTemplate jdbc, ObjectMapper objectMapper) {
        this.jdbc = jdbc;
        this.objectMapper = objectMapper;
    }

    private boolean questionExistsForTenant(String questionId, String instituteId, String courseId) {
        Integer count = jdbc.queryForObject(
            """
            SELECT COUNT(*) FROM question_banks
             WHERE id = ?
               AND (? = 'SYSTEM' OR institute_id = ? OR institute_id = 'SYSTEM')
               AND (course_id IS NULL OR course_id = ?)
            """,
            Integer.class,
            questionId,
            instituteId,
            instituteId,
            courseId);
        return count != null && count > 0;
    }

    private void validateQuestion(TestQuestion question) {
        if (question == null ||
                question.getQuestionText() == null || question.getQuestionText().isBlank() ||
                question.getType() == null ||
                !List.of("Multiple Choice", "True/False").contains(question.getType()) ||
                question.getOptions() == null || question.getOptions().size() < 2 ||
                question.getOptions().stream().anyMatch(option -> option == null || option.isBlank()) ||
                question.getOptions().stream().map(option -> option.trim().toLowerCase(Locale.ROOT)).distinct().count()
                    != question.getOptions().size() ||
                question.getCorrectOptionIndex() < 0 ||
                question.getCorrectOptionIndex() >= question.getOptions().size() ||
                question.getMarks() <= 0) {
            throw new IllegalArgumentException("The examination question is invalid.");
        }
    }

    private boolean courseExistsForTenant(String courseId) {
        String tenantId = requireTenant();
        return "SYSTEM".equalsIgnoreCase(tenantId)
            ? exists("SELECT COUNT(*) FROM courses WHERE id = ?", courseId)
            : jdbc.queryForObject(
                "SELECT COUNT(*) FROM courses WHERE id = ? AND institute_id = ?",
                Integer.class,
                courseId,
                tenantId) > 0;
    }

    public List<Assignment> getAssignmentsForTenant() {
        String tenantId = TenantContext.getTenantId();
        List<Assignment> assignments = tenantId == null || tenantId.isBlank() || "SYSTEM".equalsIgnoreCase(tenantId)
            ? jdbc.query(ASSIGNMENT_SELECT + " ORDER BY a.due_date", this::mapAssignment)
            : jdbc.query(
                ASSIGNMENT_SELECT + " WHERE a.institute_id = ? ORDER BY a.due_date",
                this::mapAssignment,
                tenantId.trim().toUpperCase(Locale.ROOT));
        assignments.forEach(assignment ->
            assignment.setSubmissions(getSubmissionsForAssignment(assignment.getId())));
        return assignments;
    }

    @Transactional
    public Assignment addAssignment(Assignment assignment) {
        if (assignment == null || assignment.getTitle() == null || assignment.getTitle().isBlank()) {
            throw new IllegalArgumentException("Assignment title is required.");
        }
        String courseId = assignment.getCourseId();
        if (courseId == null || courseId.isBlank()) {
            courseId = findCourseId(assignment.getCourseName());
        } else if (!courseExistsForTenant(courseId)) {
            throw new IllegalArgumentException("Choose an existing course in this institute.");
        }
        if (courseId == null) throw new IllegalArgumentException("Choose an existing course for this assignment.");
        LocalDate dueDate = parseDate(assignment.getDueDate(), "Assignment due date");
        if (assignment.getId() == null || assignment.getId().isBlank()) {
            assignment.setId(UUID.randomUUID().toString());
        }
        String instituteId = assignment.getInstituteId();
        if (instituteId == null || instituteId.isBlank()) {
            instituteId = jdbc.queryForObject("SELECT institute_id FROM courses WHERE id = ?", String.class, courseId);
            assignment.setInstituteId(instituteId);
        }
        jdbc.update(
            """
            INSERT INTO assignments
                (id, institute_id, course_id, batch_id, tutor_id, title, topic, description,
                 attachment_url, instructions, submission_type, evaluation_method, late_policy,
                 max_marks, start_date, due_date)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            assignment.getId(),
            instituteId,
            courseId,
            assignment.getBatch(),
            assignment.getTutorId(),
            assignment.getTitle().trim(),
            assignment.getTopic(),
            assignment.getDescription(),
            assignment.getAttachmentUrl(),
            assignment.getInstructions(),
            assignment.getSubmissionType(),
            assignment.getEvaluationMethod(),
            assignment.getLatePolicy(),
            assignment.getMaxMarks(),
            assignment.getStartDate() == null || assignment.getStartDate().isBlank()
                ? null
                : parseDate(assignment.getStartDate(), "Assignment start date"),
            dueDate);
        return getAssignmentById(assignment.getId());
    }

    @Transactional
    public AssignmentSubmission submitAssignment(String assignmentId, AssignmentSubmission submission) {
        if (submission == null || submission.getStudentId() == null || submission.getStudentId().isBlank()) {
            throw new IllegalArgumentException("A signed-in student is required to submit an assignment.");
        }
        if (!assignmentExistsForTenant(assignmentId)) {
            throw new IllegalArgumentException("Assignment not found.");
        }
        String studentName = jdbc.query(
            "SELECT CONCAT(first_name, ' ', last_name) FROM users WHERE id = ?",
            rs -> rs.next() ? rs.getString(1) : null,
            submission.getStudentId());
        if (studentName == null) throw new IllegalArgumentException("Student account not found.");
        submission.setAssignmentId(assignmentId);
        submission.setStudentName(studentName);
        submission.setStatus("Submitted");
        String submissionType = submission.getSubmissionType();
        if (submissionType == null || submissionType.isBlank()) {
            submissionType = submission.getTextAnswer() == null || submission.getTextAnswer().isBlank()
                ? "FILE_UPLOAD"
                : "TEXT_ANSWER";
        }
        if (!List.of("FILE_UPLOAD", "GITHUB_REPO", "GITHUB_PR", "EXTERNAL_URL", "ONLINE_CODE", "TEXT_ANSWER")
                .contains(submissionType)) {
            throw new IllegalArgumentException("Choose a valid assignment submission type.");
        }
        if (submission.getId() == null || submission.getId().isBlank()) {
            submission.setId(UUID.randomUUID().toString());
        }

        String existingId = jdbc.query(
            "SELECT id FROM assignment_submissions WHERE assignment_id = ? AND student_id = ? ORDER BY submitted_at DESC LIMIT 1",
            rs -> rs.next() ? rs.getString(1) : null,
            assignmentId,
            submission.getStudentId());
        if (existingId == null) {
            jdbc.update(
                """
                INSERT INTO assignment_submissions
                    (id, assignment_id, student_id, submission_type, file_url, file_name, github_repo_url,
                     github_commit_pr_url, external_project_url, code_content, text_answer, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Submitted')
                """,
                submission.getId(),
                assignmentId,
                submission.getStudentId(),
                submissionType,
                submission.getFileUrl(),
                submission.getFileName(),
                submission.getGithubRepoUrl(),
                submission.getGithubCommitOrPrUrl(),
                submission.getExternalProjectUrl(),
                submission.getCodeContent(),
                submission.getTextAnswer());
        } else {
            submission.setId(existingId);
            jdbc.update(
                """
                UPDATE assignment_submissions
                   SET submission_type = ?, file_url = ?, file_name = ?, github_repo_url = ?,
                       github_commit_pr_url = ?, external_project_url = ?, code_content = ?, text_answer = ?,
                       status = 'Submitted', submitted_at = CURRENT_TIMESTAMP
                 WHERE id = ?
                """,
                submissionType,
                submission.getFileUrl(),
                submission.getFileName(),
                submission.getGithubRepoUrl(),
                submission.getGithubCommitOrPrUrl(),
                submission.getExternalProjectUrl(),
                submission.getCodeContent(),
                submission.getTextAnswer(),
                existingId);
            jdbc.update("DELETE FROM assignment_evaluations WHERE submission_id = ?", existingId);
        }
        return getSubmissionById(submission.getId());
    }

    @Transactional
    public AssignmentSubmission gradeSubmission(
            String assignmentId, String submissionId, int marks, String remarks, String status) {
        if (!assignmentExistsForTenant(assignmentId)) {
            throw new IllegalArgumentException("Assignment not found.");
        }
        if (!List.of("Graded", "Resubmission Requested").contains(status)) {
            throw new IllegalArgumentException("Choose a valid submission status.");
        }
        AssignmentSubmission submission = getSubmissionById(submissionId);
        if (submission == null || !assignmentId.equals(submission.getAssignmentId())) {
            throw new IllegalArgumentException("Assignment submission not found.");
        }
        Integer maximumMarks = jdbc.queryForObject(
            "SELECT max_marks FROM assignments WHERE id = ?",
            Integer.class,
            assignmentId);
        if (maximumMarks == null || marks < 0 || marks > maximumMarks) {
            throw new IllegalArgumentException("Grade must be between zero and the assignment's maximum marks.");
        }
        int evaluationCount = jdbc.queryForObject(
            "SELECT COUNT(*) FROM assignment_evaluations WHERE submission_id = ?",
            Integer.class,
            submissionId);
        if (evaluationCount == 0) {
            jdbc.update(
                "INSERT INTO assignment_evaluations (id, submission_id, final_marks, tutor_remarks) VALUES (?, ?, ?, ?)",
                UUID.randomUUID().toString(),
                submissionId,
                marks,
                remarks);
        } else {
            jdbc.update(
                "UPDATE assignment_evaluations SET final_marks = ?, tutor_remarks = ?, evaluated_at = CURRENT_TIMESTAMP WHERE submission_id = ?",
                marks,
                remarks,
                submissionId);
        }
        jdbc.update("UPDATE assignment_submissions SET status = ? WHERE id = ?", status, submissionId);
        return getSubmissionById(submissionId);
    }

    public List<OnlineTest> getTestsForTenant() {
        String tenantId = TenantContext.getTenantId();
        List<OnlineTest> tests = tenantId == null || tenantId.isBlank() || "SYSTEM".equalsIgnoreCase(tenantId)
            ? jdbc.query(TEST_SELECT + " ORDER BY e.title", this::mapTest)
            : jdbc.query(
                TEST_SELECT + " WHERE e.institute_id = ? ORDER BY e.title",
                this::mapTest,
                tenantId.trim().toUpperCase(Locale.ROOT));
        tests.forEach(test -> test.setQuestions(getQuestions(test.getId())));
        return tests;
    }

    public List<TestQuestion> getQuestionBankForTenant() {
        String tenantId = requireTenant();
        return "SYSTEM".equalsIgnoreCase(tenantId)
            ? jdbc.query(
                """
                SELECT id, institute_id, course_id, created_by_id, topic, question_text, question_type,
                       options_json, correct_option_index, explanation, marks
                  FROM question_banks ORDER BY topic, question_text
                """,
                this::mapQuestion)
            : jdbc.query(
                """
                SELECT id, institute_id, course_id, created_by_id, topic, question_text, question_type,
                       options_json, correct_option_index, explanation, marks
                  FROM question_banks
                 WHERE institute_id = ? OR institute_id = 'SYSTEM'
                 ORDER BY topic, question_text
                """,
                this::mapQuestion,
                tenantId);
    }

    @Transactional
    public TestQuestion addQuestionToBank(TestQuestion question, String createdById) {
        String tenantId = requireTenant();
        validateQuestion(question);
        if (question.getCourseId() != null && !question.getCourseId().isBlank() &&
                !courseExistsForTenant(question.getCourseId())) {
            throw new IllegalArgumentException("Choose a course in this institute.");
        }
        if (question.getId() == null || question.getId().isBlank()) {
            question.setId(UUID.randomUUID().toString());
        }
        question.setInstituteId(tenantId);
        question.setCreatedById(createdById);
        if (question.getTopic() == null || question.getTopic().isBlank()) {
            question.setTopic("General");
        }
        jdbc.update(
            """
            INSERT INTO question_banks
                (id, institute_id, course_id, created_by_id, topic, question_type, question_text,
                 options_json, correct_option_index, explanation, marks)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            question.getId(),
            tenantId,
            question.getCourseId(),
            createdById,
            question.getTopic(),
            question.getType(),
            question.getQuestionText().trim(),
            serializeOptions(question.getOptions()),
            question.getCorrectOptionIndex(),
            question.getExplanation(),
            question.getMarks());
        return question;
    }

    @Transactional
    public void deleteQuestionFromBank(String questionId) {
        String tenantId = requireTenant();
        Integer linkedCount = jdbc.queryForObject(
            "SELECT COUNT(*) FROM exam_questions WHERE question_id = ?",
            Integer.class,
            questionId);
        if (linkedCount != null && linkedCount > 0) {
            throw new IllegalArgumentException("A question used in an examination cannot be deleted.");
        }
        int deleted = "SYSTEM".equalsIgnoreCase(tenantId)
            ? jdbc.update("DELETE FROM question_banks WHERE id = ?", questionId)
            : jdbc.update(
                "DELETE FROM question_banks WHERE id = ? AND institute_id = ?",
                questionId,
                tenantId);
        if (deleted == 0) throw new IllegalArgumentException("Question not found.");
    }

    @Transactional
    public OnlineTest addTest(OnlineTest test) {
        if (test == null || test.getTestName() == null || test.getTestName().isBlank()) {
            throw new IllegalArgumentException("Test title is required.");
        }
        if (test.getDurationMinutes() < 5 || test.getDurationMinutes() > 300 ||
                test.getMaximumMarks() <= 0 ||
                test.getPassingMarks() < 0 || test.getPassingMarks() > test.getMaximumMarks() ||
                test.getNegativeMarkRatio() < 0 || test.getNegativeMarkRatio() > 1) {
            throw new IllegalArgumentException("The examination settings are invalid.");
        }
        String courseId = test.getCourseId();
        if (courseId == null || courseId.isBlank()) {
            courseId = findCourseId(test.getCourseName());
        } else if (!courseExistsForTenant(courseId)) {
            throw new IllegalArgumentException("Choose an existing course in this institute.");
        }
        if (courseId == null) throw new IllegalArgumentException("Choose an existing course for this test.");
        if (test.getId() == null || test.getId().isBlank()) test.setId(UUID.randomUUID().toString());
        String instituteId = test.getInstituteId();
        if (instituteId == null || instituteId.isBlank()) {
            instituteId = jdbc.queryForObject("SELECT institute_id FROM courses WHERE id = ?", String.class, courseId);
        }
        jdbc.update(
            """
            INSERT INTO exams
                (id, institute_id, course_id, batch_id, tutor_id, title, category, technology,
                 duration_minutes, total_marks, passing_marks, randomize_questions, negative_marking,
                 negative_mark_ratio, results_published, start_time, end_time)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            test.getId(),
            instituteId,
            courseId,
            test.getBatch(),
            test.getTutorId(),
            test.getTestName().trim(),
            test.getCategory() == null ? "Exam" : test.getCategory(),
            test.getTechnology(),
            test.getDurationMinutes(),
            test.getMaximumMarks(),
            test.getPassingMarks(),
            test.isRandomQuestions(),
            test.isNegativeMarking(),
            test.getNegativeMarkRatio(),
            test.isPublishedResults(),
            parseTimestamp(test.getStartDate()),
            parseTimestamp(test.getEndDate()));

        List<TestQuestion> questions = test.getQuestions() == null ? List.of() : test.getQuestions();
        if (questions.isEmpty()) throw new IllegalArgumentException("Select at least one examination question.");
        for (int index = 0; index < questions.size(); index++) {
            TestQuestion question = questions.get(index);
            validateQuestion(question);
            if (question.getId() == null || question.getId().isBlank()) {
                question.setId(UUID.randomUUID().toString());
            }
            question.setInstituteId(instituteId);
            if (question.getCourseId() != null && !question.getCourseId().equals(courseId)) {
                throw new IllegalArgumentException("A selected question belongs to another course.");
            }
            Integer existingQuestion = jdbc.queryForObject(
                "SELECT COUNT(*) FROM question_banks WHERE id = ?",
                Integer.class,
                question.getId());
            if (existingQuestion == null || existingQuestion == 0) {
                jdbc.update(
                    """
                    INSERT INTO question_banks
                        (id, institute_id, course_id, created_by_id, topic, question_type, question_text,
                         options_json, correct_option_index, explanation, marks)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    question.getId(),
                    instituteId,
                    courseId,
                    test.getTutorId(),
                    question.getTopic() == null ? "General" : question.getTopic(),
                    question.getType(),
                    question.getQuestionText(),
                    serializeOptions(question.getOptions()),
                    question.getCorrectOptionIndex(),
                    question.getExplanation(),
                    question.getMarks());
            } else if (!questionExistsForTenant(question.getId(), instituteId, courseId)) {
                throw new IllegalArgumentException("A selected question is not available in this institute or course.");
            }
            jdbc.update(
                "INSERT INTO exam_questions (exam_id, question_id, question_order) VALUES (?, ?, ?)",
                test.getId(),
                question.getId(),
                index);
        }
        return getTestById(test.getId());
    }

    @Transactional
    public TestResult submitTest(String testId, String studentId, String studentName, Map<String, Integer> selectedAnswers) {
        if (!testExistsForTenant(testId)) {
            throw new IllegalArgumentException("Test not found.");
        }
        OnlineTest test = getTestById(testId);
        if (test == null) throw new IllegalArgumentException("Test not found.");
        if (studentId == null || studentId.isBlank()) {
            throw new IllegalArgumentException("A signed-in student is required to submit a test.");
        }
        String savedStudentName = jdbc.query(
            "SELECT CONCAT(first_name, ' ', last_name) FROM users WHERE id = ?",
            rs -> rs.next() ? rs.getString(1) : null,
            studentId);
        if (savedStudentName == null) throw new IllegalArgumentException("Student account not found.");
        Integer priorAttempts = jdbc.queryForObject(
            "SELECT COUNT(*) FROM exam_attempts WHERE exam_id = ? AND student_id = ?",
            Integer.class,
            testId,
            studentId);
        if (priorAttempts != null && priorAttempts > 0) {
            throw new IllegalArgumentException("This examination has already been submitted.");
        }

        Map<String, Integer> answers = selectedAnswers == null ? Map.of() : selectedAnswers;
        if (answers.keySet().stream().anyMatch(questionId ->
                test.getQuestions().stream().noneMatch(question -> question.getId().equals(questionId)))) {
            throw new IllegalArgumentException("The submitted answers do not match this examination.");
        }
        double rawScore = 0;
        int correct = 0;
        int wrong = 0;
        for (TestQuestion question : test.getQuestions()) {
            Integer selected = answers.get(question.getId());
            if (selected == null) continue;
            if (selected < 0 || selected >= question.getOptions().size()) {
                throw new IllegalArgumentException("The submitted answers do not match this examination.");
            }
            if (selected == question.getCorrectOptionIndex()) {
                rawScore += question.getMarks();
                correct++;
            } else {
                wrong++;
                if (test.isNegativeMarking()) {
                    rawScore -= question.getMarks() * test.getNegativeMarkRatio();
                }
            }
        }
        int score = Math.max(0, (int) Math.round(rawScore));
        String status = score >= test.getPassingMarks() ? "PASSED" : "FAILED";
        String attemptId = UUID.randomUUID().toString();
        jdbc.update(
            "INSERT INTO exam_attempts (id, exam_id, student_id, submitted_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)",
            attemptId,
            testId,
            studentId);
        for (TestQuestion question : test.getQuestions()) {
            Integer selected = answers.get(question.getId());
            BigDecimal marksAwarded = selected != null && selected == question.getCorrectOptionIndex()
                ? BigDecimal.valueOf(question.getMarks())
                : BigDecimal.ZERO;
            jdbc.update(
                """
                INSERT INTO exam_answers
                    (id, attempt_id, question_id, selected_option_index, marks_awarded)
                VALUES (?, ?, ?, ?, ?)
                """,
                UUID.randomUUID().toString(),
                attemptId,
                question.getId(),
                selected,
                marksAwarded);
        }
        int percentage = test.getMaximumMarks() <= 0
            ? 0
            : (int) Math.round((double) score * 100 / test.getMaximumMarks());
        jdbc.update(
            "INSERT INTO exam_results (attempt_id, total_score, percentage, status) VALUES (?, ?, ?, ?)",
            attemptId,
            score,
            percentage,
            status);

        TestResult result = new TestResult(
            attemptId,
            testId,
            studentId,
            savedStudentName,
            score,
            test.getMaximumMarks(),
            correct,
            wrong,
            status);
        result.setPercentage(percentage);
        return result;
    }

    private List<AssignmentSubmission> getSubmissionsForAssignment(String assignmentId) {
        return jdbc.query(
            """
            SELECT s.id, s.assignment_id, s.student_id, CONCAT(u.first_name, ' ', u.last_name) AS student_name,
                   s.submitted_at, s.submission_type, s.file_url, s.file_name, s.github_repo_url,
                   s.github_commit_pr_url, s.external_project_url, s.code_content, s.text_answer, s.status,
                   ev.final_marks, ev.tutor_remarks
              FROM assignment_submissions s
              JOIN users u ON u.id = s.student_id
              LEFT JOIN assignment_evaluations ev ON ev.submission_id = s.id
             WHERE s.assignment_id = ?
             ORDER BY s.submitted_at
            """,
            this::mapSubmission,
            assignmentId);
    }

    private Assignment getAssignmentById(String assignmentId) {
        Assignment assignment = jdbc.queryForObject(
            ASSIGNMENT_SELECT + " WHERE a.id = ?",
            this::mapAssignment,
            assignmentId);
        assignment.setSubmissions(getSubmissionsForAssignment(assignmentId));
        return assignment;
    }

    private AssignmentSubmission getSubmissionById(String submissionId) {
        List<AssignmentSubmission> submissions = jdbc.query(
            """
            SELECT s.id, s.assignment_id, s.student_id, CONCAT(u.first_name, ' ', u.last_name) AS student_name,
                   s.submitted_at, s.submission_type, s.file_url, s.file_name, s.github_repo_url,
                   s.github_commit_pr_url, s.external_project_url, s.code_content, s.text_answer, s.status,
                   ev.final_marks, ev.tutor_remarks
              FROM assignment_submissions s
              JOIN users u ON u.id = s.student_id
              LEFT JOIN assignment_evaluations ev ON ev.submission_id = s.id
             WHERE s.id = ?
            """,
            this::mapSubmission,
            submissionId);
        return submissions.isEmpty() ? null : submissions.get(0);
    }

    private OnlineTest getTestById(String testId) {
        List<OnlineTest> tests = jdbc.query(TEST_SELECT + " WHERE e.id = ?", this::mapTest, testId);
        if (tests.isEmpty()) return null;
        OnlineTest test = tests.get(0);
        test.setQuestions(getQuestions(testId));
        return test;
    }

    private List<TestQuestion> getQuestions(String testId) {
        return jdbc.query(
            """
            SELECT q.id, q.institute_id, q.course_id, q.created_by_id, q.topic,
                   q.question_text, q.question_type, q.options_json,
                   q.correct_option_index, q.explanation, q.marks
              FROM exam_questions eq
              JOIN question_banks q ON q.id = eq.question_id
             WHERE eq.exam_id = ?
             ORDER BY eq.question_order
            """,
            this::mapQuestion,
            testId);
    }

    private String findCourseId(String courseName) {
        if (courseName == null || courseName.isBlank()) return null;
        String tenantId = requireTenant();
        if ("SYSTEM".equalsIgnoreCase(tenantId)) {
            return jdbc.query(
                "SELECT id FROM courses WHERE LOWER(name) = LOWER(?) ORDER BY created_at LIMIT 1",
                rs -> rs.next() ? rs.getString(1) : null,
                courseName.trim());
        }
        return jdbc.query(
            "SELECT id FROM courses WHERE LOWER(name) = LOWER(?) AND institute_id = ? ORDER BY created_at LIMIT 1",
            rs -> rs.next() ? rs.getString(1) : null,
            courseName.trim(),
            tenantId);
    }

    private boolean exists(String sql, String id) {
        Integer count = jdbc.queryForObject(sql, Integer.class, id);
        return count != null && count > 0;
    }

    private boolean assignmentExistsForTenant(String assignmentId) {
        String tenantId = requireTenant();
        return "SYSTEM".equalsIgnoreCase(tenantId)
            ? exists("SELECT COUNT(*) FROM assignments WHERE id = ?", assignmentId)
            : jdbc.queryForObject(
                "SELECT COUNT(*) FROM assignments WHERE id = ? AND institute_id = ?",
                Integer.class,
                assignmentId,
                tenantId) > 0;
    }

    private boolean testExistsForTenant(String testId) {
        String tenantId = requireTenant();
        return "SYSTEM".equalsIgnoreCase(tenantId)
            ? exists("SELECT COUNT(*) FROM exams WHERE id = ?", testId)
            : jdbc.queryForObject(
                "SELECT COUNT(*) FROM exams WHERE id = ? AND institute_id = ?",
                Integer.class,
                testId,
                tenantId) > 0;
    }

    private String requireTenant() {
        String tenantId = TenantContext.getTenantId();
        if (tenantId == null || tenantId.isBlank()) {
            throw new IllegalStateException("An institute context is required for this assessment operation.");
        }
        return tenantId.trim().toUpperCase(Locale.ROOT);
    }

    private LocalDate parseDate(String value, String field) {
        try {
            return LocalDate.parse(value);
        } catch (RuntimeException ex) {
            throw new IllegalArgumentException(field + " must use YYYY-MM-DD format.", ex);
        }
    }

    private Timestamp parseTimestamp(String value) {
        if (value == null || value.isBlank()) return null;
        return Timestamp.valueOf(parseDate(value, "Test date").atStartOfDay());
    }

    private String serializeOptions(List<String> options) {
        try {
            return objectMapper.writeValueAsString(options == null ? List.of() : options);
        } catch (JsonProcessingException ex) {
            throw new IllegalArgumentException("Question options could not be stored.", ex);
        }
    }

    private Assignment mapAssignment(ResultSet rs, int rowNum) throws SQLException {
        Assignment assignment = new Assignment();
        assignment.setId(rs.getString("id"));
        assignment.setInstituteId(rs.getString("institute_id"));
        assignment.setCourseId(rs.getString("course_id"));
        assignment.setBatch(rs.getString("batch_id"));
        assignment.setTutorId(rs.getString("tutor_id"));
        assignment.setTitle(rs.getString("title"));
        assignment.setCourseName(rs.getString("course_name"));
        assignment.setTopic(rs.getString("topic"));
        assignment.setDescription(rs.getString("description"));
        assignment.setInstructions(rs.getString("instructions"));
        assignment.setSubmissionType(rs.getString("submission_type"));
        assignment.setEvaluationMethod(rs.getString("evaluation_method"));
        assignment.setLatePolicy(rs.getString("late_policy"));
        java.sql.Date startDate = rs.getDate("start_date");
        assignment.setStartDate(startDate == null ? null : startDate.toLocalDate().toString());
        assignment.setDueDate(rs.getDate("due_date").toLocalDate().toString());
        assignment.setMaxMarks(rs.getInt("max_marks"));
        assignment.setAttachmentUrl(rs.getString("attachment_url"));
        assignment.setSubmissions(new ArrayList<>());
        return assignment;
    }

    private AssignmentSubmission mapSubmission(ResultSet rs, int rowNum) throws SQLException {
        AssignmentSubmission submission = new AssignmentSubmission();
        submission.setId(rs.getString("id"));
        submission.setAssignmentId(rs.getString("assignment_id"));
        submission.setStudentId(rs.getString("student_id"));
        submission.setStudentName(rs.getString("student_name"));
        submission.setSubmissionDate(rs.getTimestamp("submitted_at").toInstant().toString());
        submission.setSubmissionType(rs.getString("submission_type"));
        submission.setFileUrl(rs.getString("file_url"));
        String fileName = rs.getString("file_name");
        submission.setFileName(fileName == null ? "" : fileName);
        submission.setGithubRepoUrl(rs.getString("github_repo_url"));
        submission.setGithubCommitOrPrUrl(rs.getString("github_commit_pr_url"));
        submission.setExternalProjectUrl(rs.getString("external_project_url"));
        submission.setCodeContent(rs.getString("code_content"));
        submission.setTextAnswer(rs.getString("text_answer"));
        submission.setStatus(rs.getString("status"));
        BigDecimal marks = rs.getBigDecimal("final_marks");
        submission.setMarks(marks == null ? null : marks.intValue());
        submission.setRemarks(rs.getString("tutor_remarks"));
        return submission;
    }

    private OnlineTest mapTest(ResultSet rs, int rowNum) throws SQLException {
        OnlineTest test = new OnlineTest();
        test.setId(rs.getString("id"));
        test.setInstituteId(rs.getString("institute_id"));
        test.setCourseId(rs.getString("course_id"));
        test.setBatch(rs.getString("batch_id"));
        test.setTutorId(rs.getString("tutor_id"));
        test.setTestName(rs.getString("title"));
        test.setCategory(rs.getString("category"));
        test.setTechnology(rs.getString("technology"));
        test.setCourseName(rs.getString("course_name"));
        test.setDurationMinutes(rs.getInt("duration_minutes"));
        test.setTotalQuestions(rs.getInt("total_questions"));
        test.setMaximumMarks(rs.getInt("total_marks"));
        test.setPassingMarks(rs.getInt("passing_marks"));
        Timestamp start = rs.getTimestamp("start_time");
        Timestamp end = rs.getTimestamp("end_time");
        test.setStartDate(start == null ? null : start.toLocalDateTime().toLocalDate().toString());
        test.setEndDate(end == null ? null : end.toLocalDateTime().toLocalDate().toString());
        test.setNegativeMarking(rs.getBoolean("negative_marking"));
        test.setNegativeMarkRatio(rs.getDouble("negative_mark_ratio"));
        test.setRandomQuestions(rs.getBoolean("randomize_questions"));
        test.setPublishedResults(rs.getBoolean("results_published"));
        test.setQuestions(new ArrayList<>());
        return test;
    }

    private TestQuestion mapQuestion(ResultSet rs, int rowNum) throws SQLException {
        TestQuestion question = new TestQuestion();
        question.setId(rs.getString("id"));
        question.setInstituteId(rs.getString("institute_id"));
        question.setCourseId(rs.getString("course_id"));
        question.setCreatedById(rs.getString("created_by_id"));
        question.setTopic(rs.getString("topic"));
        question.setQuestionText(rs.getString("question_text"));
        question.setType(rs.getString("question_type"));
        String options = rs.getString("options_json");
        try {
            question.setOptions(options == null ? List.of() : objectMapper.readValue(options, new TypeReference<>() {}));
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Stored test question options are invalid JSON.", ex);
        }
        question.setCorrectOptionIndex(rs.getInt("correct_option_index"));
        question.setExplanation(rs.getString("explanation"));
        question.setMarks(rs.getInt("marks"));
        return question;
    }
}
