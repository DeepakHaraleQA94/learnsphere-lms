package com.learnsphere.service;

import com.learnsphere.model.User;
import com.learnsphere.websocket.ChatSessionRegistry;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class CommunicationService {
    private final JdbcTemplate jdbc;
    private final UserService users;
    private final ChatSessionRegistry chatSessions;

    public CommunicationService(
            JdbcTemplate jdbc,
            UserService users,
            ChatSessionRegistry chatSessions) {
        this.jdbc = jdbc;
        this.users = users;
        this.chatSessions = chatSessions;
    }

    public List<ContactView> contacts(User actor, String tenantId) {
        requireTenantAccess(actor, tenantId);
        return users.getAllUsers().stream()
                .distinct()
                .filter(user -> !user.getId().equals(actor.getId()))
                .filter(user -> "Active".equalsIgnoreCase(user.getStatus()))
                .filter(user -> "SUPER_ADMIN".equalsIgnoreCase(user.getRole()) ||
                        tenantId.equalsIgnoreCase(user.getInstituteId()) ||
                        "SUPER_ADMIN".equalsIgnoreCase(actor.getRole()))
                .map(this::toContact)
                .sorted((left, right) -> left.displayName().compareToIgnoreCase(right.displayName()))
                .toList();
    }

    @Transactional
    public ConversationView createConversation(User actor, String tenantId, CreateConversationRequest request) {
        if (request == null) throw badRequest("Conversation details are required.");
        List<String> participantIds = new ArrayList<>(new LinkedHashSet<>(request.participantIds() == null
                ? List.of()
                : request.participantIds()));
        participantIds.remove(actor.getId());
        participantIds.add(actor.getId());
        if (participantIds.size() < 2 || participantIds.size() > 30) {
            throw badRequest("A conversation must have between 2 and 30 participants.");
        }

        List<User> participants = participantIds.stream()
                .map(this::activeUser)
                .toList();
        String conversationTenant = resolveConversationTenant(actor, tenantId, participants);
        participants.stream()
                .filter(user -> !"SUPER_ADMIN".equalsIgnoreCase(user.getRole()))
                .filter(user -> !conversationTenant.equalsIgnoreCase(user.getInstituteId()))
                .findAny()
                .ifPresent(user -> {
                    throw forbidden("All conversation participants must belong to the same institute.");
                });

        String type = participants.size() == 2 ? "DIRECT" : "GROUP";
        String title = request.title() == null ? "" : request.title().trim();
        if (title.isEmpty()) {
            title = type.equals("DIRECT")
                    ? participants.stream().filter(user -> !user.getId().equals(actor.getId()))
                            .map(this::displayName).findFirst().orElse("Direct message")
                    : "Group conversation";
        }
        if (title.length() > 160) throw badRequest("Conversation titles cannot exceed 160 characters.");

        Instant now = Instant.now();
        String id = UUID.randomUUID().toString();
        jdbc.update(
                "INSERT INTO chat_conversations (id, institute_id, conversation_type, title, created_by, latest_message, created_at, updated_at) VALUES (?, ?, ?, ?, ?, '', ?, ?)",
                id, conversationTenant, type, title, actor.getId(), Timestamp.from(now), Timestamp.from(now));
        for (User participant : participants) {
            jdbc.update(
                    "INSERT INTO chat_participants (conversation_id, user_id, display_name, participant_role, last_read_at) VALUES (?, ?, ?, ?, ?)",
                    id, participant.getId(), displayName(participant), participant.getRole(), Timestamp.from(now));
        }
        return conversation(id, actor);
    }

    public List<ConversationView> conversations(User actor, String tenantId) {
        requireTenantAccess(actor, tenantId);
        String sql = "SELECT c.id, c.institute_id, c.conversation_type, c.title, c.latest_message, c.updated_at " +
                "FROM chat_conversations c JOIN chat_participants p ON p.conversation_id = c.id " +
                "WHERE p.user_id = ? " +
                ("SYSTEM".equalsIgnoreCase(tenantId) && "SUPER_ADMIN".equalsIgnoreCase(actor.getRole())
                        ? ""
                        : "AND c.institute_id = ? ") +
                "ORDER BY c.updated_at DESC";
        List<ConversationRow> rows = "SYSTEM".equalsIgnoreCase(tenantId) &&
                "SUPER_ADMIN".equalsIgnoreCase(actor.getRole())
                ? jdbc.query(sql, (rs, row) -> new ConversationRow(
                        rs.getString("id"), rs.getString("institute_id"), rs.getString("conversation_type"),
                        rs.getString("title"), rs.getString("latest_message"), instant(rs.getTimestamp("updated_at"))),
                        actor.getId())
                : jdbc.query(sql, (rs, row) -> new ConversationRow(
                        rs.getString("id"), rs.getString("institute_id"), rs.getString("conversation_type"),
                        rs.getString("title"), rs.getString("latest_message"), instant(rs.getTimestamp("updated_at"))),
                        actor.getId(), tenantId);
        return rows.stream().map(row -> toConversationView(row, actor)).toList();
    }

    public ConversationView conversation(String conversationId, User actor) {
        List<ConversationRow> rows = jdbc.query(
                "SELECT id, institute_id, conversation_type, title, latest_message, updated_at FROM chat_conversations WHERE id = ?",
                (rs, row) -> new ConversationRow(
                        rs.getString("id"), rs.getString("institute_id"), rs.getString("conversation_type"),
                        rs.getString("title"), rs.getString("latest_message"), instant(rs.getTimestamp("updated_at"))),
                conversationId);
        if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Conversation not found.");
        requireParticipant(conversationId, actor);
        return toConversationView(rows.get(0), actor);
    }

    public List<ChatMessageView> messages(String conversationId, User actor, int requestedLimit) {
        requireParticipant(conversationId, actor);
        int limit = Math.max(1, Math.min(requestedLimit, 100));
        List<ChatMessageView> messages = jdbc.query(
                "SELECT id, conversation_id, sender_id, sender_name, body, sent_at FROM chat_messages WHERE conversation_id = ? ORDER BY sent_at DESC LIMIT ?",
                (rs, row) -> new ChatMessageView(
                        rs.getString("id"), rs.getString("conversation_id"), rs.getString("sender_id"),
                        rs.getString("sender_name"), rs.getString("body"), instant(rs.getTimestamp("sent_at"))),
                conversationId, limit);
        java.util.Collections.reverse(messages);
        return messages;
    }

    @Transactional
    public ChatMessageView sendMessage(String conversationId, User actor, String body) {
        requireParticipant(conversationId, actor);
        String normalized = body == null ? "" : body.trim();
        if (normalized.isEmpty()) throw badRequest("Message cannot be empty.");
        if (normalized.length() > 4000) throw badRequest("Messages cannot exceed 4000 characters.");

        Instant sentAt = Instant.now();
        ChatMessageView message = new ChatMessageView(
                UUID.randomUUID().toString(), conversationId, actor.getId(), displayName(actor), normalized, sentAt);
        jdbc.update(
                "INSERT INTO chat_messages (id, conversation_id, sender_id, sender_name, body, sent_at) VALUES (?, ?, ?, ?, ?, ?)",
                message.id(), message.conversationId(), message.senderId(), message.senderName(),
                message.body(), Timestamp.from(sentAt));
        jdbc.update(
                "UPDATE chat_conversations SET latest_message = ?, updated_at = ? WHERE id = ?",
                normalized.substring(0, Math.min(normalized.length(), 280)), Timestamp.from(sentAt), conversationId);
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                chatSessions.publish(conversationId, Map.of("type", "MESSAGE", "message", message));
            }
        });
        return message;
    }

    @Transactional
    public void markConversationRead(String conversationId, User actor) {
        requireParticipant(conversationId, actor);
        jdbc.update(
                "UPDATE chat_participants SET last_read_at = ? WHERE conversation_id = ? AND user_id = ?",
                Timestamp.from(Instant.now()), conversationId, actor.getId());
    }

    public boolean isParticipant(String conversationId, String userId) {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM chat_participants WHERE conversation_id = ? AND user_id = ?",
                Integer.class, conversationId, userId);
        return count != null && count > 0;
    }

    public List<ForumPostView> forumPosts(User actor, String tenantId) {
        requireTenantAccess(actor, tenantId);
        String sql = "SELECT id, institute_id, category, title, body, author_id, author_name, author_role, status, created_at, updated_at " +
                "FROM forum_posts WHERE status <> 'HIDDEN' " +
                ("SYSTEM".equalsIgnoreCase(tenantId) && "SUPER_ADMIN".equalsIgnoreCase(actor.getRole())
                        ? ""
                        : "AND (institute_id = ? OR institute_id = 'SYSTEM') ") +
                "ORDER BY updated_at DESC LIMIT 100";
        List<ForumPostView> posts = "SYSTEM".equalsIgnoreCase(tenantId) &&
                "SUPER_ADMIN".equalsIgnoreCase(actor.getRole())
                ? jdbc.query(sql, (rs, row) -> toForumPost(rs))
                : jdbc.query(sql, (rs, row) -> toForumPost(rs), tenantId);
        return posts.stream().map(this::withReplies).toList();
    }

    @Transactional
    public ForumPostView createForumPost(User actor, String tenantId, CreateForumPostRequest request) {
        if (request == null) throw badRequest("Forum post details are required.");
        String category = normalizedChoice(request.category(), Set.of("QUESTION", "ERROR", "DISCUSSION"));
        String title = requiredText(request.title(), "A title is required.", 160);
        String body = requiredText(request.body(), "Post details are required.", 8000);
        Instant now = Instant.now();
        String id = UUID.randomUUID().toString();
        jdbc.update(
                "INSERT INTO forum_posts (id, institute_id, category, title, body, author_id, author_name, author_role, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'OPEN', ?, ?)",
                id, tenantId, category, title, body, actor.getId(), displayName(actor), actor.getRole(),
                Timestamp.from(now), Timestamp.from(now));
        return forumPost(id, actor, tenantId);
    }

    @Transactional
    public ForumReplyView replyToForumPost(String postId, User actor, String tenantId, String body) {
        ForumPostView post = forumPost(postId, actor, tenantId);
        if ("SYSTEM".equalsIgnoreCase(post.instituteId()) && !"SUPER_ADMIN".equalsIgnoreCase(actor.getRole())) {
            throw forbidden("Replies to platform-wide announcements are restricted to Super Admins.");
        }
        if ("RESOLVED".equals(post.status()) || "HIDDEN".equals(post.status())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This discussion is closed.");
        }
        String normalized = requiredText(body, "Reply text is required.", 4000);
        Instant now = Instant.now();
        ForumReplyView reply = new ForumReplyView(
                UUID.randomUUID().toString(), postId, actor.getId(), displayName(actor), actor.getRole(), normalized, now);
        jdbc.update(
                "INSERT INTO forum_replies (id, post_id, author_id, author_name, author_role, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
                reply.id(), reply.postId(), reply.authorId(), reply.authorName(), reply.authorRole(),
                reply.body(), Timestamp.from(now));
        jdbc.update("UPDATE forum_posts SET updated_at = ? WHERE id = ?", Timestamp.from(now), postId);
        return reply;
    }

    @Transactional
    public void resolveForumPost(String postId, User actor, String tenantId) {
        ForumPostView post = forumPost(postId, actor, tenantId);
        boolean mayResolve = post.authorId().equals(actor.getId()) ||
                "TUTOR".equalsIgnoreCase(actor.getRole()) ||
                "INSTITUTE_ADMIN".equalsIgnoreCase(actor.getRole()) ||
                "SUPER_ADMIN".equalsIgnoreCase(actor.getRole());
        if (!mayResolve) throw forbidden("Only the author or staff can resolve this discussion.");
        jdbc.update("UPDATE forum_posts SET status = 'RESOLVED', updated_at = ? WHERE id = ?",
                Timestamp.from(Instant.now()), postId);
    }

    @Transactional
    public void hideForumPost(String postId, User actor) {
        if (!"SUPER_ADMIN".equalsIgnoreCase(actor.getRole())) {
            throw forbidden("Only Super Admins can hide forum posts.");
        }
        int updated = jdbc.update("UPDATE forum_posts SET status = 'HIDDEN', updated_at = ? WHERE id = ?",
                Timestamp.from(Instant.now()), postId);
        if (updated == 0) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Forum post not found.");
    }

    @Transactional
    public JobPostView createJobPost(User actor, String tenantId, CreateJobPostRequest request) {
        if (!"TUTOR".equalsIgnoreCase(actor.getRole()) && !"SUPER_ADMIN".equalsIgnoreCase(actor.getRole())) {
            throw forbidden("Only tutors and Super Admins can submit job openings.");
        }
        if (request == null) throw badRequest("Job post details are required.");
        String company = requiredText(request.companyName(), "Company name is required.", 160);
        String title = requiredText(request.jobTitle(), "Job title is required.", 160);
        String description = requiredText(request.description(), "Job description is required.", 8000);
        String location = requiredText(request.location(), "Location is required.", 160);
        String workMode = normalizedChoice(request.workMode(), Set.of("REMOTE", "HYBRID", "ON_SITE"));
        String employmentType = normalizedChoice(request.employmentType(), Set.of("FULL_TIME", "INTERNSHIP", "CONTRACT"));
        String experience = requiredText(request.experienceRequired(), "Experience requirements are required.", 80);
        String salary = requiredText(request.salaryRange(), "Salary information is required.", 100);
        String eligibility = requiredText(request.eligibilityCriteria(), "Eligibility criteria are required.", 1000);
        String instructions = requiredText(request.applicationInstructions(), "Application instructions are required.", 1000);
        if (request.vacancies() < 1 || request.vacancies() > 10000) throw badRequest("Vacancies must be between 1 and 10000.");
        if (request.deadline() == null || request.deadline().isBefore(LocalDate.now())) {
            throw badRequest("The application deadline must be today or later.");
        }
        List<String> technologies = request.requiredTechnologies() == null
                ? List.of()
                : request.requiredTechnologies().stream().map(String::trim).filter(value -> !value.isEmpty()).distinct().limit(30).toList();
        if (technologies.isEmpty()) throw badRequest("Add at least one required technology.");

        String approvalStatus = "SUPER_ADMIN".equalsIgnoreCase(actor.getRole()) ? "ACTIVE" : "PENDING_APPROVAL";
        Instant now = Instant.now();
        String id = UUID.randomUUID().toString();
        jdbc.update(
                "INSERT INTO community_job_posts (id, institute_id, company_name, job_title, description, location, work_mode, employment_type, experience_required, salary_range, required_technologies, deadline, vacancies, eligibility_criteria, application_instructions, posted_by_id, posted_by_name, approval_status, posted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                id, tenantId, company, title, description, location, workMode, employmentType, experience, salary,
                String.join(",", technologies), request.deadline(), request.vacancies(), eligibility, instructions,
                actor.getId(), displayName(actor), approvalStatus, Timestamp.from(now));
        return jobPost(id);
    }

    public List<JobPostView> publishedJobs(User actor, String tenantId) {
        requireTenantAccess(actor, tenantId);
        String sql = "SELECT * FROM community_job_posts WHERE approval_status = 'ACTIVE' AND deadline >= CURRENT_DATE " +
                ("SYSTEM".equalsIgnoreCase(tenantId) && "SUPER_ADMIN".equalsIgnoreCase(actor.getRole())
                        ? ""
                        : "AND (institute_id = ? OR institute_id = 'SYSTEM') ") +
                "ORDER BY posted_at DESC";
        return "SYSTEM".equalsIgnoreCase(tenantId) && "SUPER_ADMIN".equalsIgnoreCase(actor.getRole())
                ? jdbc.query(sql, (rs, row) -> toJobPost(rs))
                : jdbc.query(sql, (rs, row) -> toJobPost(rs), tenantId);
    }

    public List<JobPostView> managedJobs(User actor) {
        if ("SUPER_ADMIN".equalsIgnoreCase(actor.getRole())) {
            return jdbc.query("SELECT * FROM community_job_posts ORDER BY posted_at DESC",
                    (rs, row) -> toJobPost(rs));
        }
        if (!"TUTOR".equalsIgnoreCase(actor.getRole())) {
            throw forbidden("Only tutors and Super Admins can manage job posts.");
        }
        return jdbc.query("SELECT * FROM community_job_posts WHERE posted_by_id = ? ORDER BY posted_at DESC",
                (rs, row) -> toJobPost(rs), actor.getId());
    }

    @Transactional
    public JobPostView moderateJobPost(String jobId, User actor, String action) {
        if (!"SUPER_ADMIN".equalsIgnoreCase(actor.getRole())) {
            throw forbidden("Only Super Admins can moderate job posts.");
        }
        String status = switch (action == null ? "" : action.trim().toUpperCase()) {
            case "APPROVE" -> "ACTIVE";
            case "REJECT" -> "REJECTED";
            case "CLOSE" -> "CLOSED";
            default -> throw badRequest("Choose APPROVE, REJECT, or CLOSE.");
        };
        int updated = jdbc.update(
                "UPDATE community_job_posts SET approval_status = ? WHERE id = ?",
                status, jobId);
        if (updated == 0) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Job post not found.");
        return jobPost(jobId);
    }

    @Transactional
    public JobApplicationView applyForJob(
            String jobId, User actor, String tenantId, String resumeFileName, String coverNote) {
        if (!"STUDENT".equalsIgnoreCase(actor.getRole())) {
            throw forbidden("Only students can apply for job openings.");
        }
        requireTenantAccess(actor, tenantId);
        JobPostView job = jobPost(jobId);
        if (!"ACTIVE".equals(job.approvalStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This job is not accepting applications.");
        }
        if (!tenantId.equalsIgnoreCase(job.instituteId()) && !"SYSTEM".equalsIgnoreCase(job.instituteId())) {
            throw forbidden("This job is not available in your institute.");
        }
        if (job.deadline().isBefore(LocalDate.now())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The application deadline has passed.");
        }
        String resume = requiredText(resumeFileName, "Select a resume before applying.", 255);
        String note = coverNote == null ? "" : coverNote.trim();
        if (note.length() > 2000) throw badRequest("Cover notes cannot exceed 2000 characters.");
        Integer existing = jdbc.queryForObject(
                "SELECT COUNT(*) FROM community_job_applications WHERE job_id = ? AND applicant_id = ?",
                Integer.class, jobId, actor.getId());
        if (existing != null && existing > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You have already applied for this opening.");
        }

        Instant appliedAt = Instant.now();
        JobApplicationView application = new JobApplicationView(
                UUID.randomUUID().toString(), job.id(), job.companyName(), job.jobTitle(), actor.getId(),
                displayName(actor), actor.getEmail(), actor.getInstituteId(), resume, note, "APPLIED", appliedAt);
        try {
            jdbc.update(
                    "INSERT INTO community_job_applications (id, job_id, applicant_id, student_name, student_email, institute_id, resume_file_name, cover_note, status, applied_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    application.id(), application.jobId(), application.studentId(), application.studentName(),
                    application.studentEmail(), application.instituteId(), application.resumeFileName(),
                    application.coverNote(), application.status(), Timestamp.from(appliedAt));
        } catch (DuplicateKeyException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You have already applied for this opening.");
        }
        return application;
    }

    public List<JobApplicationView> jobApplications(User actor) {
        if (!"STUDENT".equalsIgnoreCase(actor.getRole())) {
            throw forbidden("Only students can view their job applications.");
        }
        return jdbc.query(
                "SELECT a.id, a.job_id, j.company_name, j.job_title, a.applicant_id, a.student_name, a.student_email, a.institute_id, a.resume_file_name, a.cover_note, a.status, a.applied_at " +
                        "FROM community_job_applications a JOIN community_job_posts j ON j.id = a.job_id " +
                        "WHERE a.applicant_id = ? ORDER BY a.applied_at DESC",
                (rs, row) -> toJobApplication(rs), actor.getId());
    }

    @Transactional
    public JobApplicationView withdrawJobApplication(String applicationId, User actor) {
        if (!"STUDENT".equalsIgnoreCase(actor.getRole())) {
            throw forbidden("Only students can withdraw their applications.");
        }
        int updated = jdbc.update(
                "UPDATE community_job_applications SET status = 'WITHDRAWN' WHERE id = ? AND applicant_id = ? AND status <> 'WITHDRAWN'",
                applicationId, actor.getId());
        if (updated == 0) {
            Integer count = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM community_job_applications WHERE id = ? AND applicant_id = ?",
                    Integer.class, applicationId, actor.getId());
            if (count == null || count == 0) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Job application not found.");
            }
        }
        List<JobApplicationView> applications = jdbc.query(
                "SELECT a.id, a.job_id, j.company_name, j.job_title, a.applicant_id, a.student_name, a.student_email, a.institute_id, a.resume_file_name, a.cover_note, a.status, a.applied_at " +
                        "FROM community_job_applications a JOIN community_job_posts j ON j.id = a.job_id WHERE a.id = ?",
                (rs, row) -> toJobApplication(rs), applicationId);
        if (applications.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Job application not found.");
        return applications.get(0);
    }

    private ConversationView toConversationView(ConversationRow row, User actor) {
        List<ParticipantView> participants = jdbc.query(
                "SELECT user_id, display_name, participant_role FROM chat_participants WHERE conversation_id = ? ORDER BY display_name",
                (rs, index) -> new ParticipantView(rs.getString("user_id"), rs.getString("display_name"), rs.getString("participant_role")),
                row.id());
        Integer unread = jdbc.queryForObject(
                "SELECT COUNT(*) FROM chat_messages m JOIN chat_participants p ON p.conversation_id = m.conversation_id " +
                        "WHERE m.conversation_id = ? AND p.user_id = ? AND m.sender_id <> ? " +
                        "AND (p.last_read_at IS NULL OR m.sent_at > p.last_read_at)",
                Integer.class, row.id(), actor.getId(), actor.getId());
        return new ConversationView(row.id(), row.instituteId(), row.type(), row.title(), row.latestMessage(),
                row.updatedAt(), participants, unread == null ? 0 : unread);
    }

    private ForumPostView forumPost(String postId, User actor, String tenantId) {
        List<ForumPostView> rows = jdbc.query(
                "SELECT id, institute_id, category, title, body, author_id, author_name, author_role, status, created_at, updated_at " +
                        "FROM forum_posts WHERE id = ? AND status <> 'HIDDEN'",
                (rs, row) -> toForumPost(rs), postId);
        if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Forum post not found.");
        ForumPostView post = rows.get(0);
        requireTenantAccess(actor, tenantId);
        if (!"SUPER_ADMIN".equalsIgnoreCase(actor.getRole()) &&
                !tenantId.equalsIgnoreCase(post.instituteId()) &&
                !"SYSTEM".equalsIgnoreCase(post.instituteId())) {
            throw forbidden("This discussion belongs to another institute.");
        }
        return post;
    }

    private ForumPostView withReplies(ForumPostView post) {
        List<ForumReplyView> replies = jdbc.query(
                "SELECT id, post_id, author_id, author_name, author_role, body, created_at FROM forum_replies WHERE post_id = ? ORDER BY created_at",
                (rs, row) -> new ForumReplyView(
                        rs.getString("id"), rs.getString("post_id"), rs.getString("author_id"),
                        rs.getString("author_name"), rs.getString("author_role"), rs.getString("body"),
                        instant(rs.getTimestamp("created_at"))),
                post.id());
        return new ForumPostView(post.id(), post.instituteId(), post.category(), post.title(), post.body(),
                post.authorId(), post.authorName(), post.authorRole(), post.status(), post.createdAt(),
                post.updatedAt(), replies);
    }

    private ForumPostView toForumPost(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new ForumPostView(
                rs.getString("id"), rs.getString("institute_id"), rs.getString("category"),
                rs.getString("title"), rs.getString("body"), rs.getString("author_id"),
                rs.getString("author_name"), rs.getString("author_role"), rs.getString("status"),
                instant(rs.getTimestamp("created_at")), instant(rs.getTimestamp("updated_at")), List.of());
    }

    private JobPostView jobPost(String id) {
        List<JobPostView> rows = jdbc.query(
                "SELECT * FROM community_job_posts WHERE id = ?",
                (rs, row) -> toJobPost(rs), id);
        if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Job post not found.");
        return rows.get(0);
    }

    private JobPostView toJobPost(java.sql.ResultSet rs) throws java.sql.SQLException {
        String technologies = rs.getString("required_technologies");
        return new JobPostView(
                rs.getString("id"), rs.getString("institute_id"), rs.getString("company_name"),
                rs.getString("job_title"), rs.getString("description"), rs.getString("location"),
                rs.getString("work_mode"), rs.getString("employment_type"), rs.getString("experience_required"),
                rs.getString("salary_range"), technologies == null || technologies.isBlank()
                        ? List.of()
                        : Arrays.stream(technologies.split(",")).map(String::trim).filter(value -> !value.isEmpty()).toList(),
                rs.getDate("deadline").toLocalDate(), rs.getInt("vacancies"), rs.getString("eligibility_criteria"),
                rs.getString("application_instructions"), rs.getString("posted_by_id"),
                rs.getString("posted_by_name"), rs.getString("approval_status"),
                instant(rs.getTimestamp("posted_at")));
    }

    private JobApplicationView toJobApplication(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new JobApplicationView(
                rs.getString("id"), rs.getString("job_id"), rs.getString("company_name"),
                rs.getString("job_title"), rs.getString("applicant_id"), rs.getString("student_name"),
                rs.getString("student_email"), rs.getString("institute_id"), rs.getString("resume_file_name"),
                rs.getString("cover_note"), rs.getString("status"), instant(rs.getTimestamp("applied_at")));
    }

    private User activeUser(String userId) {
        User user = users.getUserById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "A conversation participant was not found."));
        if (!"Active".equalsIgnoreCase(user.getStatus())) throw forbidden("Inactive accounts cannot join conversations.");
        return user;
    }

    private void requireParticipant(String conversationId, User actor) {
        List<String> tenants = jdbc.query(
                "SELECT institute_id FROM chat_conversations WHERE id = ?",
                (rs, row) -> rs.getString("institute_id"), conversationId);
        if (tenants.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Conversation not found.");
        if (!"SUPER_ADMIN".equalsIgnoreCase(actor.getRole()) &&
                !actor.getInstituteId().equalsIgnoreCase(tenants.get(0))) {
            throw forbidden("This conversation belongs to another institute.");
        }
        if (!isParticipant(conversationId, actor.getId())) throw forbidden("You are not a participant in this conversation.");
    }

    private String resolveConversationTenant(User actor, String requestedTenant, List<User> participants) {
        if (!"SUPER_ADMIN".equalsIgnoreCase(actor.getRole())) {
            requireTenantAccess(actor, requestedTenant);
            return actor.getInstituteId();
        }
        Set<String> tenantIds = participants.stream()
                .filter(user -> !"SUPER_ADMIN".equalsIgnoreCase(user.getRole()))
                .map(User::getInstituteId)
                .collect(Collectors.toSet());
        if (tenantIds.size() > 1) throw badRequest("A conversation cannot mix participants from different institutes.");
        if (!tenantIds.isEmpty()) return tenantIds.iterator().next();
        if (requestedTenant == null || requestedTenant.isBlank() || "SYSTEM".equalsIgnoreCase(requestedTenant)) {
            throw badRequest("Choose an institute for a Super Admin conversation.");
        }
        return requestedTenant.trim().toUpperCase();
    }

    private void requireTenantAccess(User actor, String tenantId) {
        if ("SUPER_ADMIN".equalsIgnoreCase(actor.getRole())) return;
        if (tenantId == null || !actor.getInstituteId().equalsIgnoreCase(tenantId)) {
            throw forbidden("You cannot access another institute's community.");
        }
    }

    private String normalizedChoice(String value, Set<String> allowed) {
        String normalized = value == null ? "" : value.trim().replace('-', '_').replace(' ', '_').toUpperCase();
        if (!allowed.contains(normalized)) throw badRequest("Choose a valid option.");
        return normalized;
    }

    private String requiredText(String value, String error, int maxLength) {
        String normalized = value == null ? "" : value.trim();
        if (normalized.isEmpty()) throw badRequest(error);
        if (normalized.length() > maxLength) throw badRequest("Text cannot exceed " + maxLength + " characters.");
        return normalized;
    }

    private ContactView toContact(User user) {
        return new ContactView(user.getId(), displayName(user), user.getRole(), user.getInstituteId(), user.getAvatar());
    }

    private String displayName(User user) {
        return (user.getFirstName() + " " + user.getLastName()).trim();
    }

    private Instant instant(Timestamp timestamp) {
        return timestamp == null ? null : timestamp.toInstant();
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private ResponseStatusException forbidden(String message) {
        return new ResponseStatusException(HttpStatus.FORBIDDEN, message);
    }

    private record ConversationRow(String id, String instituteId, String type, String title,
                                   String latestMessage, Instant updatedAt) {}

    public record ContactView(String userId, String displayName, String role, String instituteId, String avatar) {}
    public record ParticipantView(String userId, String displayName, String role) {}
    public record ConversationView(String id, String instituteId, String type, String title, String latestMessage,
                                   Instant updatedAt, List<ParticipantView> participants, int unreadCount) {}
    public record ChatMessageView(String id, String conversationId, String senderId, String senderName,
                                  String body, Instant sentAt) {}
    public record CreateConversationRequest(String title, List<String> participantIds) {}
    public record ForumReplyView(String id, String postId, String authorId, String authorName,
                                 String authorRole, String body, Instant createdAt) {}
    public record ForumPostView(String id, String instituteId, String category, String title, String body,
                                String authorId, String authorName, String authorRole, String status,
                                Instant createdAt, Instant updatedAt, List<ForumReplyView> replies) {}
    public record CreateForumPostRequest(String category, String title, String body) {}
    public record JobPostView(String id, String instituteId, String companyName, String jobTitle, String description,
                              String location, String workMode, String employmentType, String experienceRequired,
                              String salaryRange, List<String> requiredTechnologies, LocalDate deadline, int vacancies,
                              String eligibilityCriteria, String applicationInstructions, String postedById,
                              String postedByName, String approvalStatus, Instant postedAt) {}
    public record CreateJobPostRequest(String companyName, String jobTitle, String description, String location,
                                       String workMode, String employmentType, String experienceRequired,
                                       String salaryRange, List<String> requiredTechnologies, LocalDate deadline,
                                       int vacancies, String eligibilityCriteria, String applicationInstructions) {}
    public record JobApplicationView(String id, String jobId, String companyName, String jobTitle, String studentId,
                                     String studentName, String studentEmail, String instituteId, String resumeFileName,
                                     String coverNote, String status, Instant appliedAt) {}
}
