package com.learnsphere.controller;

import com.learnsphere.model.*;
import com.learnsphere.security.CurrentUserResolver;
import com.learnsphere.service.CodeCompilerService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/compiler")
public class CompilerController {
    private final CodeCompilerService compilerService;
    private final CurrentUserResolver currentUserResolver;

    public CompilerController(CodeCompilerService compilerService, CurrentUserResolver currentUserResolver) {
        this.compilerService = compilerService;
        this.currentUserResolver = currentUserResolver;
    }

    @GetMapping("/problems")
    public ResponseEntity<List<PracticeProblem>> getProblems() {
        return ResponseEntity.ok(compilerService.getAllProblems());
    }

    @GetMapping("/problems/{id}")
    public ResponseEntity<PracticeProblem> getProblem(@PathVariable String id) {
        PracticeProblem prob = compilerService.getProblemById(id);
        if (prob != null) {
            return ResponseEntity.ok(prob);
        }
        return ResponseEntity.notFound().build();
    }

    @PostMapping("/problems")
    public ResponseEntity<PracticeProblem> createProblem(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody PracticeProblem problem) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(compilerService.createProblem(currentUserResolver.requireUser(authorization), problem));
    }

    @DeleteMapping("/problems/{id}")
    public ResponseEntity<Void> deleteProblem(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String id) {
        compilerService.deleteProblem(currentUserResolver.requireUser(authorization), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/submissions")
    public ResponseEntity<List<CodeSubmission>> getSubmissions(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestParam(required = false) String studentId) {
        return ResponseEntity.ok(compilerService.getSubmissions(currentUserResolver.requireUser(authorization), studentId));
    }

    @PostMapping("/submissions")
    public ResponseEntity<CodeSubmission> saveSubmission(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody SubmissionRequest request) {
        User actor = currentUserResolver.requireUser(authorization);
        return ResponseEntity.status(HttpStatus.CREATED).body(compilerService.saveSubmission(
            actor,
            request.problemId(),
            request.language(),
            request.sourceCode(),
            request.result()
        ));
    }

    public record SubmissionRequest(
            String problemId,
            String language,
            String sourceCode,
            CodeExecutionResult result) {}
}
