package com.learnsphere.controller;

import com.learnsphere.model.*;
import com.learnsphere.security.CurrentUserResolver;
import com.learnsphere.security.TenantContext;
import com.learnsphere.service.AssessmentService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/assessments")
public class AssessmentController {
    private final AssessmentService assessmentService;
    private final CurrentUserResolver currentUserResolver;

    public AssessmentController(AssessmentService assessmentService, CurrentUserResolver currentUserResolver) {
        this.assessmentService = assessmentService;
        this.currentUserResolver = currentUserResolver;
    }

    @GetMapping("/assignments")
    public ResponseEntity<List<Assignment>> getAssignments(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute) {
        setTenant(currentUserResolver.requireUser(authorization), requestedInstitute);
        return ResponseEntity.ok(assessmentService.getAssignmentsForTenant());
    }

    @PostMapping("/assignments")
    public ResponseEntity<Assignment> createAssignment(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute,
            @RequestBody Assignment assignment) {
        User actor = currentUserResolver.requireUser(authorization);
        requireStaff(actor);
        String tenant = setTenant(actor, requestedInstitute);
        if (assignment.getInstituteId() != null && !assignment.getInstituteId().equalsIgnoreCase(tenant)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "The assignment does not match the active institute.");
        }
        assignment.setInstituteId(tenant);
        if ("TUTOR".equalsIgnoreCase(actor.getRole())) assignment.setTutorId(actor.getId());
        return ResponseEntity.ok(assessmentService.addAssignment(assignment));
    }

    @PostMapping("/assignments/{id}/submit")
    public ResponseEntity<AssignmentSubmission> submitAssignment(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute,
            @PathVariable String id,
            @RequestBody AssignmentSubmission submission) {
        User actor = currentUserResolver.requireUser(authorization);
        if (!"STUDENT".equalsIgnoreCase(actor.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only students can submit assignments.");
        }
        setTenant(actor, requestedInstitute);
        submission.setStudentId(actor.getId());
        submission.setStudentName(actor.getFirstName() + " " + actor.getLastName());
        return ResponseEntity.ok(assessmentService.submitAssignment(id, submission));
    }

    @PostMapping("/assignments/{assignmentId}/grade/{submissionId}")
    public ResponseEntity<AssignmentSubmission> gradeSubmission(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute,
            @PathVariable String assignmentId,
            @PathVariable String submissionId,
            @RequestBody Map<String, Object> body) {
        User actor = currentUserResolver.requireUser(authorization);
        requireStaff(actor);
        setTenant(actor, requestedInstitute);
        int marks = Integer.parseInt(body.get("marks").toString());
        String remarks = (String) body.get("remarks");
        String status = body.get("status") instanceof String value ? value : "Graded";
        return ResponseEntity.ok(assessmentService.gradeSubmission(assignmentId, submissionId, marks, remarks, status));
    }

    @GetMapping("/tests")
    public ResponseEntity<List<OnlineTest>> getTests(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute) {
        User actor = currentUserResolver.requireUser(authorization);
        setTenant(actor, requestedInstitute);
        List<OnlineTest> tests = assessmentService.getTestsForTenant();
        if ("STUDENT".equalsIgnoreCase(actor.getRole())) {
            tests.forEach(test -> test.getQuestions().forEach(question -> {
                question.setCorrectOptionIndex(-1);
                question.setExplanation("");
            }));
        }
        return ResponseEntity.ok(tests);
    }

    @GetMapping("/questions")
    public ResponseEntity<List<TestQuestion>> getQuestionBank(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute) {
        User actor = currentUserResolver.requireUser(authorization);
        requireStaff(actor);
        setTenant(actor, requestedInstitute);
        return ResponseEntity.ok(assessmentService.getQuestionBankForTenant());
    }

    @GetMapping("/practice-questions")
    public ResponseEntity<List<TestQuestion>> getPracticeQuestions(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute) {
        User actor = currentUserResolver.requireUser(authorization);
        if (!"STUDENT".equalsIgnoreCase(actor.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only students can access the mock-practice question bank.");
        }
        setTenant(actor, requestedInstitute);
        return ResponseEntity.ok(assessmentService.getQuestionBankForTenant());
    }

    @PostMapping("/questions")
    public ResponseEntity<TestQuestion> addQuestion(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute,
            @RequestBody TestQuestion question) {
        User actor = currentUserResolver.requireUser(authorization);
        requireStaff(actor);
        setTenant(actor, requestedInstitute);
        return ResponseEntity.ok(assessmentService.addQuestionToBank(question, actor.getId()));
    }

    @DeleteMapping("/questions/{id}")
    public ResponseEntity<Void> deleteQuestion(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute,
            @PathVariable String id) {
        User actor = currentUserResolver.requireUser(authorization);
        requireStaff(actor);
        setTenant(actor, requestedInstitute);
        assessmentService.deleteQuestionFromBank(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/tests")
    public ResponseEntity<OnlineTest> createTest(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute,
            @RequestBody OnlineTest test) {
        User actor = currentUserResolver.requireUser(authorization);
        requireStaff(actor);
        String tenant = setTenant(actor, requestedInstitute);
        if (test.getInstituteId() != null && !test.getInstituteId().equalsIgnoreCase(tenant)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "The examination does not match the active institute.");
        }
        test.setInstituteId(tenant);
        if ("TUTOR".equalsIgnoreCase(actor.getRole())) test.setTutorId(actor.getId());
        return ResponseEntity.ok(assessmentService.addTest(test));
    }

    @PostMapping("/tests/{id}/submit")
    public ResponseEntity<TestResult> submitTest(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute,
            @PathVariable String id,
            @RequestBody Map<String, Object> payload) {
        User actor = currentUserResolver.requireUser(authorization);
        if (!"STUDENT".equalsIgnoreCase(actor.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only students can submit examinations.");
        }
        setTenant(actor, requestedInstitute);
        @SuppressWarnings("unchecked")
        Map<String, Integer> answers = (Map<String, Integer>) payload.get("answers");
        return ResponseEntity.ok(assessmentService.submitTest(
                id,
                actor.getId(),
                actor.getFirstName() + " " + actor.getLastName(),
                answers));
    }

    private String setTenant(User actor, String requestedInstitute) {
        String tenant = currentUserResolver.resolveTenant(actor, requestedInstitute);
        TenantContext.setTenantId(tenant);
        return tenant;
    }

    private void requireStaff(User actor) {
        if (!"SUPER_ADMIN".equalsIgnoreCase(actor.getRole()) &&
                !"INSTITUTE_ADMIN".equalsIgnoreCase(actor.getRole()) &&
                !"TUTOR".equalsIgnoreCase(actor.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only staff can manage assessments.");
        }
    }
}
