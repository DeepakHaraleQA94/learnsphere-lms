package com.learnsphere.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.learnsphere.model.CodeExecutionResult;
import com.learnsphere.model.CodeSubmission;
import com.learnsphere.model.PracticeProblem;
import com.learnsphere.model.TestCase;
import com.learnsphere.model.User;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class CodeCompilerService {
    private static final Pattern NUMBER = Pattern.compile("\\d+(?:\\.\\d+)?");
    private final JdbcTemplate jdbc;
    private final ObjectMapper objectMapper;

    public CodeCompilerService(JdbcTemplate jdbc, ObjectMapper objectMapper) {
        this.jdbc = jdbc;
        this.objectMapper = objectMapper;
    }

    public List<PracticeProblem> getAllProblems() {
        List<PracticeProblem> problems = jdbc.query(
            """
            SELECT q.id, q.title, q.language_code, q.difficulty, q.description, q.category,
                   q.input_format, q.output_format, q.sample_input, q.sample_output,
                   q.starter_templates_json
              FROM coding_questions q
             ORDER BY q.title, q.id
            """,
            this::mapProblem
        );
        problems.forEach(this::loadTestCases);
        return problems;
    }

    public PracticeProblem getProblemById(String id) {
        List<PracticeProblem> problems = jdbc.query(
            """
            SELECT q.id, q.title, q.language_code, q.difficulty, q.description, q.category,
                   q.input_format, q.output_format, q.sample_input, q.sample_output,
                   q.starter_templates_json
              FROM coding_questions q
             WHERE q.id = ?
            """,
            this::mapProblem,
            id
        );
        if (problems.isEmpty()) return null;
        PracticeProblem problem = problems.get(0);
        loadTestCases(problem);
        return problem;
    }

    @Transactional
    public PracticeProblem createProblem(User actor, PracticeProblem problem) {
        requireSuperAdmin(actor);
        if (problem == null || blank(problem.getTitle()) || blank(problem.getDescription()) ||
                blank(problem.getLanguage()) || problem.getTestCases() == null || problem.getTestCases().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "A title, description, language, and at least one test case are required.");
        }

        String id = blank(problem.getId()) ? UUID.randomUUID().toString() : problem.getId().trim();
        if (jdbc.queryForObject("SELECT COUNT(*) FROM coding_questions WHERE id = ?", Integer.class, id) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A coding challenge with this ID already exists.");
        }
        String language = problem.getLanguage().trim().toLowerCase(Locale.ROOT);
        if (jdbc.queryForObject(
                "SELECT COUNT(*) FROM programming_languages WHERE code = ?", Integer.class, language) == 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The selected programming language is not supported.");
        }

        String difficulty = toDatabaseDifficulty(problem.getDifficulty());
        String templatesJson = writeJson(problem.getStarterCodeTemplates() == null
            ? Map.of()
            : problem.getStarterCodeTemplates());
        jdbc.update(
            """
            INSERT INTO coding_questions
                (id, language_code, title, difficulty, description, category, input_format, output_format,
                 sample_input, sample_output, starter_templates_json)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CAST(? AS JSON))
            """,
            id,
            language,
            problem.getTitle().trim(),
            difficulty,
            problem.getDescription().trim(),
            problem.getCategory(),
            problem.getInputFormat(),
            problem.getOutputFormat(),
            problem.getSampleInput(),
            problem.getSampleOutput(),
            templatesJson
        );

        for (TestCase testCase : problem.getTestCases()) {
            if (testCase == null || testCase.getInput() == null || testCase.getExpectedOutput() == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Each test case needs input and expected output.");
            }
            jdbc.update(
                """
                INSERT INTO coding_test_cases (id, question_id, input_data, expected_output, is_hidden)
                VALUES (?, ?, ?, ?, ?)
                """,
                blank(testCase.getId()) ? UUID.randomUUID().toString() : testCase.getId().trim(),
                id,
                testCase.getInput(),
                testCase.getExpectedOutput(),
                testCase.isHidden()
            );
        }
        return getProblemById(id);
    }

    @Transactional
    public void deleteProblem(User actor, String id) {
        requireSuperAdmin(actor);
        Integer submissionCount = jdbc.queryForObject(
            "SELECT COUNT(*) FROM code_submissions WHERE question_id = ?", Integer.class, id);
        if (submissionCount != null && submissionCount > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                "A challenge with student submissions cannot be deleted.");
        }
        int deleted = jdbc.update("DELETE FROM coding_questions WHERE id = ?", id);
        if (deleted == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Coding challenge not found.");
        }
    }

    public List<CodeSubmission> getSubmissions(User actor, String requestedStudentId) {
        boolean student = "STUDENT".equalsIgnoreCase(actor.getRole());
        String studentId = student ? actor.getId() : requestedStudentId;
        if (student && requestedStudentId != null && !requestedStudentId.equals(actor.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only view your own code submissions.");
        }
        String sql = """
            SELECT s.id, s.student_id, u.first_name, u.last_name, s.question_id, q.title,
                   s.language_code, s.source_code, r.status, r.passed_cases, r.total_cases,
                   r.execution_time_ms, s.submitted_at
              FROM code_submissions s
              JOIN users u ON u.id = s.student_id
              JOIN coding_questions q ON q.id = s.question_id
              LEFT JOIN code_execution_results r ON r.submission_id = s.id
             WHERE (? IS NULL OR s.student_id = ?)
               AND (? = 'SUPER_ADMIN' OR u.institute_code = ?)
             ORDER BY s.submitted_at DESC
            """;
        return jdbc.query(sql, (rs, rowNum) -> mapSubmission(rs), studentId, studentId, actor.getRole(), actor.getInstituteId());
    }

    @Transactional
    public CodeSubmission saveSubmission(User actor, String problemId, String language, String sourceCode,
                                         CodeExecutionResult result) {
        if (!"STUDENT".equalsIgnoreCase(actor.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only students can submit coding solutions.");
        }
        if (blank(problemId) || blank(language) || blank(sourceCode) || result == null ||
                result.getTotalTestCases() < 1 || result.getTestCaseResults() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A graded coding result is required to save a submission.");
        }
        String normalizedLanguage = language.trim().toLowerCase(Locale.ROOT);
        if (jdbc.queryForObject(
                "SELECT COUNT(*) FROM programming_languages WHERE code = ?", Integer.class, normalizedLanguage) == 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The selected programming language is not supported.");
        }
        PracticeProblem problem = getProblemById(problemId);
        if (problem == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Coding challenge not found.");
        }
        if (result.getStatus() == null ||
                !List.of("PASSED", "FAILED", "COMPILATION_ERROR", "RUNTIME_ERROR", "TIMEOUT").contains(result.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The execution result has an unsupported status.");
        }
        Integer expectedCaseCount = jdbc.queryForObject(
            "SELECT COUNT(*) FROM coding_test_cases WHERE question_id = ?", Integer.class, problemId);
        if (expectedCaseCount == null || result.getTotalTestCases() != expectedCaseCount ||
                result.getPassedTestCases() < 0 || result.getPassedTestCases() > result.getTotalTestCases() ||
                ("PASSED".equals(result.getStatus()) && result.getPassedTestCases() != result.getTotalTestCases()) ||
                ("FAILED".equals(result.getStatus()) && result.getPassedTestCases() == result.getTotalTestCases())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The execution result does not match the challenge test cases.");
        }

        String submissionId = UUID.randomUUID().toString();
        String executionId = UUID.randomUUID().toString();
        String status = "PASSED".equals(result.getStatus()) ? "PASSED" :
            "COMPILATION_ERROR".equals(result.getStatus()) ? "COMPILATION_ERROR" :
            "TIMEOUT".equals(result.getStatus()) ? "TIMEOUT" : "FAILED";
        jdbc.update(
            """
            INSERT INTO code_submissions (id, student_id, question_id, language_code, source_code)
            VALUES (?, ?, ?, ?, ?)
            """,
            submissionId, actor.getId(), problemId, normalizedLanguage, sourceCode
        );
        jdbc.update(
            """
            INSERT INTO code_execution_results
                (id, submission_id, status, passed_cases, total_cases, execution_time_ms, memory_kb,
                 compiler_output, result_json)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, CAST(? AS JSON))
            """,
            executionId,
            submissionId,
            status,
            result.getPassedTestCases(),
            result.getTotalTestCases(),
            parseExecutionTime(result.getExecutionTime()),
            parseMemory(result.getMemoryUsage()),
            result.getCompilerOutput(),
            writeJson(result)
        );
        return getSubmissions(actor, actor.getId()).stream()
            .filter(submission -> submissionId.equals(submission.getId()))
            .findFirst()
            .orElseThrow(() -> new IllegalStateException("The saved coding submission could not be reloaded."));
    }

    private void loadTestCases(PracticeProblem problem) {
        List<TestCase> cases = jdbc.query(
            """
            SELECT id, input_data, expected_output, is_hidden
              FROM coding_test_cases
             WHERE question_id = ?
             ORDER BY id
            """,
            (rs, rowNum) -> {
                boolean hidden = rs.getBoolean("is_hidden");
                return new TestCase(
                    rs.getString("id"),
                    hidden ? "" : rs.getString("input_data"),
                    hidden ? "" : rs.getString("expected_output"),
                    hidden
                );
            },
            problem.getId()
        );
        problem.setTestCases(cases);
    }

    private PracticeProblem mapProblem(ResultSet rs, int rowNum) throws SQLException {
        PracticeProblem problem = new PracticeProblem();
        problem.setId(rs.getString("id"));
        problem.setTitle(rs.getString("title"));
        problem.setLanguage(rs.getString("language_code"));
        problem.setDifficulty(toDisplayDifficulty(rs.getString("difficulty")));
        problem.setDescription(rs.getString("description"));
        problem.setCategory(rs.getString("category"));
        problem.setInputFormat(rs.getString("input_format"));
        problem.setOutputFormat(rs.getString("output_format"));
        problem.setSampleInput(rs.getString("sample_input"));
        problem.setSampleOutput(rs.getString("sample_output"));
        String templates = rs.getString("starter_templates_json");
        problem.setStarterCodeTemplates(readTemplates(templates));
        return problem;
    }

    private CodeSubmission mapSubmission(ResultSet rs) throws SQLException {
        CodeSubmission submission = new CodeSubmission();
        submission.setId(rs.getString("id"));
        submission.setStudentId(rs.getString("student_id"));
        submission.setStudentName((rs.getString("first_name") + " " + rs.getString("last_name")).trim());
        submission.setProblemId(rs.getString("question_id"));
        submission.setProblemTitle(rs.getString("title"));
        submission.setLanguage(rs.getString("language_code"));
        submission.setSourceCode(rs.getString("source_code"));
        submission.setStatus(rs.getString("status"));
        submission.setPassedTestCases(rs.getInt("passed_cases"));
        submission.setTotalTestCases(rs.getInt("total_cases"));
        BigDecimal executionTime = rs.getBigDecimal("execution_time_ms");
        submission.setExecutionTime(executionTime == null ? "" : executionTime + " ms");
        Timestamp submittedAt = rs.getTimestamp("submitted_at");
        submission.setTimestamp(submittedAt == null ? "" : submittedAt.toInstant().toString());
        return submission;
    }

    private String toDatabaseDifficulty(String difficulty) {
        if (difficulty == null) return "Beginner";
        return switch (difficulty.toLowerCase(Locale.ROOT)) {
            case "easy", "beginner" -> "Beginner";
            case "medium", "intermediate" -> "Intermediate";
            case "hard", "advanced" -> "Advanced";
            case "interview level" -> "Interview Level";
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported challenge difficulty.");
        };
    }

    private String toDisplayDifficulty(String difficulty) {
        return switch (difficulty) {
            case "Beginner" -> "Easy";
            case "Intermediate" -> "Medium";
            case "Advanced" -> "Hard";
            default -> difficulty;
        };
    }

    private BigDecimal parseExecutionTime(String value) {
        if (value == null) return null;
        Matcher matcher = NUMBER.matcher(value);
        if (!matcher.find()) return null;
        BigDecimal amount = new BigDecimal(matcher.group());
        return value.toLowerCase(Locale.ROOT).contains("sec")
            ? amount.multiply(BigDecimal.valueOf(1000))
            : amount;
    }

    private Integer parseMemory(String value) {
        if (value == null) return null;
        Matcher matcher = NUMBER.matcher(value);
        return matcher.find() ? new BigDecimal(matcher.group()).intValue() : null;
    }

    private String writeJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException error) {
            throw new IllegalStateException("Unable to serialize coding data for persistence.", error);
        }
    }

    private Map<String, String> readTemplates(String templates) {
        if (templates == null || templates.isBlank()) return new LinkedHashMap<>();
        try {
            return objectMapper.readValue(templates, objectMapper.getTypeFactory()
                .constructMapType(LinkedHashMap.class, String.class, String.class));
        } catch (JsonProcessingException error) {
            throw new IllegalStateException("A coding challenge contains invalid starter templates.", error);
        }
    }
    private boolean blank(String value) {
        return value == null || value.isBlank();
    }

    private void requireSuperAdmin(User actor) {
        if (!"SUPER_ADMIN".equalsIgnoreCase(actor.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only a Super Admin can manage coding challenges.");
        }
    }
}
