package com.learnsphere.controller;

import com.learnsphere.model.User;
import com.learnsphere.security.CurrentUserResolver;
import com.learnsphere.service.CommunicationService;
import com.learnsphere.service.CommunicationService.ChatMessageView;
import com.learnsphere.service.CommunicationService.ConversationView;
import com.learnsphere.service.CommunicationService.ContactView;
import com.learnsphere.service.CommunicationService.CreateConversationRequest;
import com.learnsphere.service.CommunicationService.CreateForumPostRequest;
import com.learnsphere.service.CommunicationService.CreateJobPostRequest;
import com.learnsphere.service.CommunicationService.ForumPostView;
import com.learnsphere.service.CommunicationService.ForumReplyView;
import com.learnsphere.service.CommunicationService.JobPostView;
import com.learnsphere.service.CommunicationService.JobApplicationView;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/community")
public class CommunityController {
    private final CommunicationService communications;
    private final CurrentUserResolver currentUserResolver;

    public CommunityController(CommunicationService communications, CurrentUserResolver currentUserResolver) {
        this.communications = communications;
        this.currentUserResolver = currentUserResolver;
    }

    @GetMapping("/contacts")
    public List<ContactView> contacts(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String instituteId) {
        User actor = currentUserResolver.requireUser(authorization);
        return communications.contacts(actor, currentUserResolver.resolveTenant(actor, instituteId));
    }

    @GetMapping("/chat/conversations")
    public List<ConversationView> conversations(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String instituteId) {
        User actor = currentUserResolver.requireUser(authorization);
        return communications.conversations(actor, currentUserResolver.resolveTenant(actor, instituteId));
    }

    @PostMapping("/chat/conversations")
    public ResponseEntity<ConversationView> createConversation(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String instituteId,
            @RequestBody CreateConversationRequest request) {
        User actor = currentUserResolver.requireUser(authorization);
        return ResponseEntity.status(HttpStatus.CREATED).body(
                communications.createConversation(actor, currentUserResolver.resolveTenant(actor, instituteId), request));
    }

    @GetMapping("/chat/conversations/{conversationId}/messages")
    public List<ChatMessageView> messages(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String conversationId,
            @RequestParam(defaultValue = "50") int limit) {
        User actor = currentUserResolver.requireUser(authorization);
        return communications.messages(conversationId, actor, limit);
    }

    @PostMapping("/chat/conversations/{conversationId}/messages")
    public ResponseEntity<ChatMessageView> sendMessage(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String conversationId,
            @RequestBody SendMessageRequest request) {
        User actor = currentUserResolver.requireUser(authorization);
        return ResponseEntity.status(HttpStatus.CREATED).body(
                communications.sendMessage(conversationId, actor, request == null ? null : request.body()));
    }

    @PostMapping("/chat/conversations/{conversationId}/read")
    public ResponseEntity<Map<String, String>> markRead(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String conversationId) {
        User actor = currentUserResolver.requireUser(authorization);
        communications.markConversationRead(conversationId, actor);
        return ResponseEntity.ok(Map.of("message", "Conversation marked as read."));
    }

    @GetMapping("/forum/posts")
    public List<ForumPostView> forumPosts(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String instituteId) {
        User actor = currentUserResolver.requireUser(authorization);
        return communications.forumPosts(actor, currentUserResolver.resolveTenant(actor, instituteId));
    }

    @PostMapping("/forum/posts")
    public ResponseEntity<ForumPostView> createForumPost(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String instituteId,
            @RequestBody CreateForumPostRequest request) {
        User actor = currentUserResolver.requireUser(authorization);
        String tenantId = currentUserResolver.resolveTenant(actor, instituteId);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(communications.createForumPost(actor, tenantId, request));
    }

    @PostMapping("/forum/posts/{postId}/replies")
    public ResponseEntity<ForumReplyView> replyToForumPost(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String instituteId,
            @PathVariable String postId,
            @RequestBody BodyRequest request) {
        User actor = currentUserResolver.requireUser(authorization);
        String tenantId = currentUserResolver.resolveTenant(actor, instituteId);
        return ResponseEntity.status(HttpStatus.CREATED).body(
                communications.replyToForumPost(postId, actor, tenantId, request == null ? null : request.body()));
    }

    @PostMapping("/forum/posts/{postId}/resolve")
    public ResponseEntity<Map<String, String>> resolveForumPost(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String instituteId,
            @PathVariable String postId) {
        User actor = currentUserResolver.requireUser(authorization);
        communications.resolveForumPost(postId, actor, currentUserResolver.resolveTenant(actor, instituteId));
        return ResponseEntity.ok(Map.of("message", "Discussion marked as resolved."));
    }

    @DeleteMapping("/forum/posts/{postId}")
    public ResponseEntity<Void> hideForumPost(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String postId) {
        User actor = currentUserResolver.requireUser(authorization);
        communications.hideForumPost(postId, actor);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/jobs")
    public List<JobPostView> publishedJobs(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String instituteId) {
        User actor = currentUserResolver.requireUser(authorization);
        return communications.publishedJobs(actor, currentUserResolver.resolveTenant(actor, instituteId));
    }

    @PostMapping("/jobs")
    public ResponseEntity<JobPostView> createJobPost(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String instituteId,
            @RequestBody CreateJobPostRequest request) {
        User actor = currentUserResolver.requireUser(authorization);
        String tenantId = currentUserResolver.resolveTenant(actor, instituteId);
        return ResponseEntity.status(HttpStatus.CREATED).body(communications.createJobPost(actor, tenantId, request));
    }

    @GetMapping("/jobs/manage")
    public List<JobPostView> managedJobs(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        User actor = currentUserResolver.requireUser(authorization);
        return communications.managedJobs(actor);
    }

    @PatchMapping("/jobs/{jobId}/moderation")
    public JobPostView moderateJobPost(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String jobId,
            @RequestBody ModerationRequest request) {
        User actor = currentUserResolver.requireUser(authorization);
        if (request == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Moderation action is required.");
        return communications.moderateJobPost(jobId, actor, request.action());
    }

    @PostMapping("/jobs/{jobId}/applications")
    public ResponseEntity<JobApplicationView> applyForJob(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Institute-Id", required = false) String instituteId,
            @PathVariable String jobId,
            @RequestBody ApplyForJobRequest request) {
        User actor = currentUserResolver.requireUser(authorization);
        String tenantId = currentUserResolver.resolveTenant(actor, instituteId);
        if (request == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Application details are required.");
        return ResponseEntity.status(HttpStatus.CREATED).body(
                communications.applyForJob(jobId, actor, tenantId, request.resumeFileName(), request.coverNote()));
    }

    @GetMapping("/jobs/applications")
    public List<JobApplicationView> jobApplications(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        return communications.jobApplications(currentUserResolver.requireUser(authorization));
    }

    @PostMapping("/jobs/applications/{applicationId}/withdraw")
    public JobApplicationView withdrawApplication(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String applicationId) {
        return communications.withdrawJobApplication(
                applicationId, currentUserResolver.requireUser(authorization));
    }

    public record SendMessageRequest(String body) {}
    public record BodyRequest(String body) {}
    public record ModerationRequest(String action) {}
    public record ApplyForJobRequest(String resumeFileName, String coverNote) {}
}
