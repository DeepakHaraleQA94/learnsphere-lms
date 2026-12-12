package com.learnsphere.controller;

import com.learnsphere.model.AiInterviewSession;
import com.learnsphere.model.User;
import com.learnsphere.security.CurrentUserResolver;
import com.learnsphere.service.AiInterviewService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/ai-interview")
public class AiInterviewController {
    private final AiInterviewService aiInterviewService;
    private final CurrentUserResolver currentUserResolver;

    public AiInterviewController(AiInterviewService aiInterviewService, CurrentUserResolver currentUserResolver) {
        this.aiInterviewService = aiInterviewService;
        this.currentUserResolver = currentUserResolver;
    }

    @PostMapping("/sessions")
    public ResponseEntity<AiInterviewSession> startSession(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute,
            @RequestBody AiInterviewSession session) {
        User actor = currentUserResolver.requireUser(authorization);
        String tenant = currentUserResolver.resolveTenant(actor, requestedInstitute);
        return ResponseEntity.status(HttpStatus.CREATED).body(aiInterviewService.saveSession(actor, tenant, session));
    }

    @PutMapping("/sessions/{sessionId}")
    public ResponseEntity<AiInterviewSession> updateSession(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String requestedInstitute,
            @PathVariable String sessionId,
            @RequestBody AiInterviewSession session) {
        if (session == null || !sessionId.equals(session.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Interview session ID does not match the request.");
        }
        User actor = currentUserResolver.requireUser(authorization);
        String tenant = currentUserResolver.resolveTenant(actor, requestedInstitute);
        return ResponseEntity.ok(aiInterviewService.saveSession(actor, tenant, session));
    }

    @GetMapping("/sessions")
    public ResponseEntity<List<AiInterviewSession>> getSessions(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        return ResponseEntity.ok(aiInterviewService.getSessions(currentUserResolver.requireUser(authorization)));
    }

    @GetMapping("/sessions/{sessionId}")
    public ResponseEntity<AiInterviewSession> getSession(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String sessionId) {
        return aiInterviewService.getSession(currentUserResolver.requireUser(authorization), sessionId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
