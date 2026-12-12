package com.learnsphere.service;

import com.learnsphere.model.ClassroomRegistrationRequest;
import com.learnsphere.model.ClassroomUpdateRequest;
import com.learnsphere.model.OnlineClass;
import com.learnsphere.model.User;
import io.livekit.server.AccessToken;
import io.livekit.server.CanPublish;
import io.livekit.server.CanPublishData;
import io.livekit.server.CanSubscribe;
import io.livekit.server.LiveKitAPI;
import io.livekit.server.RoomJoin;
import io.livekit.server.RoomName;
import livekit.LivekitEgress;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import retrofit2.Response;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3ClientBuilder;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;
import software.amazon.awssdk.services.s3.model.S3Exception;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;

import java.io.IOException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.sql.Date;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

@Service
public class ClassroomService {
    private static final Logger logger = LoggerFactory.getLogger(ClassroomService.class);
    private static final String CLASS_COLUMNS = "class_id, institute_id, course_id, course_name, topic, batch_name, "
            + "tutor_id, class_date, class_time, duration_minutes, class_status, recording_id, egress_id, "
            + "recording_object_key, recording_state";

    private final JdbcTemplate jdbc;
    private final UserService users;
    private final String liveKitUrl;
    private final String liveKitApiKey;
    private final String liveKitApiSecret;
    private final String s3Bucket;
    private final String s3Region;
    private final String s3Endpoint;
    private final String s3AccessKey;
    private final String s3SecretKey;
    private final boolean s3ForcePathStyle;
    private final int recordingUrlTtlSeconds;
    private volatile LiveKitAPI liveKitApi;

    public ClassroomService(
            JdbcTemplate jdbc,
            UserService users,
            @Value("${app.classroom.livekit-url:}") String liveKitUrl,
            @Value("${app.classroom.livekit-api-key:}") String liveKitApiKey,
            @Value("${app.classroom.livekit-api-secret:}") String liveKitApiSecret,
            @Value("${app.classroom.recording-s3-bucket:}") String s3Bucket,
            @Value("${app.classroom.recording-s3-region:}") String s3Region,
            @Value("${app.classroom.recording-s3-endpoint:}") String s3Endpoint,
            @Value("${app.classroom.recording-s3-access-key:}") String s3AccessKey,
            @Value("${app.classroom.recording-s3-secret-key:}") String s3SecretKey,
            @Value("${app.classroom.recording-s3-force-path-style:false}") boolean s3ForcePathStyle,
            @Value("${app.classroom.recording-url-ttl-seconds:600}") int recordingUrlTtlSeconds) {
        this.jdbc = jdbc;
        this.users = users;
        this.liveKitUrl = liveKitUrl == null ? "" : liveKitUrl.trim();
        this.liveKitApiKey = liveKitApiKey == null ? "" : liveKitApiKey.trim();
        this.liveKitApiSecret = liveKitApiSecret == null ? "" : liveKitApiSecret.trim();
        this.s3Bucket = s3Bucket == null ? "" : s3Bucket.trim();
        this.s3Region = s3Region == null ? "" : s3Region.trim();
        this.s3Endpoint = s3Endpoint == null ? "" : s3Endpoint.trim();
        this.s3AccessKey = s3AccessKey == null ? "" : s3AccessKey.trim();
        this.s3SecretKey = s3SecretKey == null ? "" : s3SecretKey.trim();
        this.s3ForcePathStyle = s3ForcePathStyle;
        this.recordingUrlTtlSeconds = recordingUrlTtlSeconds;
    }

    public OnlineClass register(User actor, ClassroomRegistrationRequest request) {
        String classId = request.classId().trim();
        if (!classId.matches("[A-Za-z0-9._-]{1,64}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Class ID contains unsupported characters.");
        }
        String instituteId = requiredInstitute(actor);
        String tutorId = request.tutorId().trim();
        authorizeScheduling(actor, instituteId, tutorId);

        LocalDate classDate;
        LocalTime classTime;
        try {
            classDate = LocalDate.parse(request.date().trim());
            classTime = LocalTime.parse(request.time().trim());
        } catch (DateTimeParseException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a valid class date and time.");
        }
        String courseId = request.courseId().trim();
        String courseName = request.courseName().trim();
        String topic = request.topic().trim();
        String batch = request.batch().trim();
        if (courseId.isEmpty() || courseName.isEmpty() || topic.isEmpty() || batch.isEmpty()
                || request.durationMinutes() < 1 || request.durationMinutes() > 600) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Class details are incomplete or invalid.");
        }

        ClassroomSession existing = findSession(classId);
        if (existing != null) {
            if (existing.matches(instituteId, courseId, courseName, topic, batch, tutorId, classDate, classTime, request.durationMinutes())) {
                authorizeHost(existing, actor);
                return toOnlineClass(existing);
            }
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That class ID is already registered.");
        }

        try {
            jdbc.update(
                    "INSERT INTO classroom_sessions (" + CLASS_COLUMNS + ", created_at, updated_at) "
                            + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Scheduled', NULL, NULL, NULL, 'NONE', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))",
                    classId, instituteId, courseId, courseName, topic, batch, tutorId,
                    Date.valueOf(classDate), classTime.toString(), request.durationMinutes());
        } catch (DuplicateKeyException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That class ID is already registered.");
        }
        return toOnlineClass(requireSession(classId));
    }

    public List<OnlineClass> getClasses(User actor) {
        boolean systemAdmin = "SUPER_ADMIN".equalsIgnoreCase(actor.getRole());
        String instituteId = systemAdmin ? null : requiredInstitute(actor);
        String query = "SELECT " + CLASS_COLUMNS + " FROM classroom_sessions";
        Object[] parameters = new Object[0];
        if (!systemAdmin) {
            query += " WHERE institute_id = ?";
            parameters = new Object[] { instituteId };
        }
        return jdbc.query(
                        query + " ORDER BY class_date, class_time",
                        (result, rowNum) -> mapSession(result.getString("class_id"), result.getString("institute_id"),
                                result.getString("course_id"), result.getString("course_name"), result.getString("topic"),
                                result.getString("batch_name"), result.getString("tutor_id"), result.getDate("class_date").toLocalDate(),
                                result.getString("class_time"), result.getInt("duration_minutes"), result.getString("class_status"),
                                result.getString("recording_id"), result.getString("egress_id"),
                                result.getString("recording_object_key"), result.getString("recording_state")),
                        parameters)
                .stream()
                .filter(session -> canAccess(session, actor))
                .map(this::toOnlineClass)
                .toList();
    }

    public JoinCredentials createJoinCredentials(User actor, String classId) {
        ClassroomSession session = requireAuthorizedSession(classId, actor);
        if (!"Live".equalsIgnoreCase(session.classStatus()) && !"Scheduled".equalsIgnoreCase(session.classStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This classroom is no longer open for live attendance.");
        }
        requireLiveKitConfigured();
        if (isHost(session, actor) && "Scheduled".equalsIgnoreCase(session.classStatus())) {
            jdbc.update(
                    "UPDATE classroom_sessions SET class_status = 'Live', updated_at = CURRENT_TIMESTAMP(3) "
                            + "WHERE class_id = ? AND class_status = 'Scheduled'",
                    session.classId());
        }

        try {
            AccessToken token = new AccessToken(liveKitApiKey, liveKitApiSecret);
            token.setIdentity(actor.getId());
            token.setName((actor.getFirstName() + " " + actor.getLastName()).trim());
            token.setTtl(Duration.ofMinutes(15).toMillis());
            token.addGrants(
                    new RoomJoin(true),
                    new RoomName(roomName(session)),
                    new CanPublish(true),
                    new CanSubscribe(true),
                    new CanPublishData(true));
            return new JoinCredentials(
                    toWebSocketUrl(liveKitUrl),
                    token.toJwt(),
                    roomName(session),
                    isHost(session, actor),
                    session.recordingState());
        } catch (IllegalArgumentException | IllegalStateException ex) {
            logger.error("Could not issue a classroom token for class {}.", session.classId(), ex);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Could not create classroom access. Check LiveKit server configuration.");
        }
    }

    public OnlineClass updateClass(User actor, String classId, ClassroomUpdateRequest updates) {
        ClassroomSession session = requireSession(classId);
        authorizeHost(session, actor);
        if (updates == null || (updates.status() == null && updates.date() == null && updates.time() == null
                && updates.durationMinutes() == null)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide at least one class update.");
        }
        String status = updates.status() == null ? session.classStatus() : updates.status().trim();
        if (!List.of("Scheduled", "Live", "Completed", "Cancelled", "Rescheduled").contains(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The requested class status is not supported.");
        }
        if ("Completed".equals(status) && "RECORDING".equals(session.recordingState())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Stop the class recording before completing the session.");
        }
        if ("Completed".equalsIgnoreCase(session.classStatus())
                && (!"Completed".equals(status) || updates.date() != null || updates.time() != null)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A completed class cannot be reopened.");
        }
        LocalDate classDate = session.classDate();
        LocalTime classTime = LocalTime.parse(session.classTime());
        int duration = session.durationMinutes();
        try {
            if (updates.date() != null) classDate = LocalDate.parse(updates.date().trim());
            if (updates.time() != null) classTime = LocalTime.parse(updates.time().trim());
        } catch (DateTimeParseException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a valid class date and time.");
        }
        if (updates.durationMinutes() != null) duration = updates.durationMinutes();
        jdbc.update(
                "UPDATE classroom_sessions SET class_status = ?, class_date = ?, class_time = ?, duration_minutes = ?, "
                        + "updated_at = CURRENT_TIMESTAMP(3) WHERE class_id = ?",
                status, Date.valueOf(classDate), classTime.toString(), duration, session.classId());
        return toOnlineClass(requireSession(classId));
    }

    public RecordingStatus startRecording(User actor, String classId) {
        ClassroomSession session = requireAuthorizedSession(classId, actor);
        authorizeHost(session, actor);
        if ("Completed".equalsIgnoreCase(session.classStatus()) || "Cancelled".equalsIgnoreCase(session.classStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Recording is unavailable for a completed or cancelled class.");
        }
        requireLiveKitConfigured();
        requireS3Configured();

        String recordingId = UUID.randomUUID().toString();
        String objectKey = "learnsphere/" + tenantFolder(session.instituteId()) + "/"
                + session.classId() + "/" + recordingId + ".mp4";
        int claimed = jdbc.update(
                "UPDATE classroom_sessions SET recording_id = ?, egress_id = NULL, recording_object_key = ?, recording_state = 'STARTING', "
                        + "class_status = 'Live', updated_at = CURRENT_TIMESTAMP(3) "
                        + "WHERE class_id = ? AND recording_state IN ('NONE', 'FAILED')",
                recordingId, objectKey, session.classId());
        if (claimed == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A recording has already started or is already available for this class.");
        }

        LivekitEgress.S3Upload.Builder s3Builder = LivekitEgress.S3Upload.newBuilder()
                .setBucket(s3Bucket)
                .setRegion(s3Region)
                .setAccessKey(s3AccessKey)
                .setSecret(s3SecretKey)
                .setForcePathStyle(s3ForcePathStyle);
        if (!s3Endpoint.isBlank()) s3Builder.setEndpoint(s3Endpoint);

        LivekitEgress.EncodedFileOutput output = LivekitEgress.EncodedFileOutput.newBuilder()
                .setFilepath(objectKey)
                .setFileType(LivekitEgress.EncodedFileType.MP4)
                .setS3(s3Builder.build())
                .build();

        LiveKitAPI api = liveKitApi();
        Response<LivekitEgress.EgressInfo> response;
        try {
            response = api.getEgress().startRoomCompositeEgress(roomName(session), output, "grid").execute();
        } catch (IOException | RuntimeException ex) {
            jdbc.update("UPDATE classroom_sessions SET recording_state = 'FAILED', updated_at = CURRENT_TIMESTAMP(3) WHERE class_id = ? AND recording_id = ?",
                    session.classId(), recordingId);
            logger.error("LiveKit could not start a recording for class {}.", session.classId(), ex);
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "The recording service could not start this recording.");
        }
        if (!response.isSuccessful() || response.body() == null || response.body().getEgressId().isBlank()) {
            jdbc.update("UPDATE classroom_sessions SET recording_state = 'FAILED', updated_at = CURRENT_TIMESTAMP(3) WHERE class_id = ? AND recording_id = ?",
                    session.classId(), recordingId);
            logger.error("LiveKit rejected a recording request for class {} with HTTP {}.", session.classId(), response.code());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "The recording service rejected the request. Check the LiveKit Egress configuration.");
        }
        try {
            jdbc.update(
                    "UPDATE classroom_sessions SET egress_id = ?, recording_state = 'RECORDING', updated_at = CURRENT_TIMESTAMP(3) "
                            + "WHERE class_id = ? AND recording_id = ?",
                    response.body().getEgressId(), session.classId(), recordingId);
        } catch (DataAccessException ex) {
            try {
                api.getEgress().stopEgress(response.body().getEgressId()).execute();
            } catch (IOException | RuntimeException stopError) {
                ex.addSuppressed(stopError);
            }
            logger.error("Could not save recording state for class {}.", session.classId(), ex);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "The recording started but its state could not be saved. Contact an administrator.");
        }
        return getRecording(actor, classId);
    }

    public RecordingStatus stopRecording(User actor, String classId) {
        ClassroomSession session = requireAuthorizedSession(classId, actor);
        authorizeHost(session, actor);
        if ("PROCESSING".equals(session.recordingState()) || "READY".equals(session.recordingState())) {
            return getRecording(actor, classId);
        }
        if (!"RECORDING".equals(session.recordingState()) || session.egressId() == null || session.egressId().isBlank()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "There is no active recording to stop.");
        }
        Response<LivekitEgress.EgressInfo> response;
        try {
            response = liveKitApi().getEgress().stopEgress(session.egressId()).execute();
        } catch (IOException | RuntimeException ex) {
            logger.error("LiveKit could not stop a recording for class {}.", session.classId(), ex);
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "The recording service could not stop this recording.");
        }
        if (!response.isSuccessful()) {
            logger.error("LiveKit rejected a stop request for class {} with HTTP {}.", session.classId(), response.code());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "The recording service rejected the stop request.");
        }
        jdbc.update(
                "UPDATE classroom_sessions SET recording_state = 'PROCESSING', updated_at = CURRENT_TIMESTAMP(3) "
                        + "WHERE class_id = ? AND recording_state = 'RECORDING'",
                session.classId());
        return getRecording(actor, classId);
    }

    public RecordingStatus getRecording(User actor, String classId) {
        ClassroomSession session = requireAuthorizedSession(classId, actor);
        String state = session.recordingState();
        if (session.recordingObjectKey() == null || session.recordingObjectKey().isBlank()
                || !List.of("PROCESSING", "READY").contains(state)) {
            return new RecordingStatus(state, null, session.classStatus());
        }
        requireS3Configured();
        try (S3Client s3 = createS3Client()) {
            s3.headObject(HeadObjectRequest.builder().bucket(s3Bucket).key(session.recordingObjectKey()).build());
            if (!"READY".equals(state)) {
                jdbc.update(
                        "UPDATE classroom_sessions SET recording_state = 'READY', updated_at = CURRENT_TIMESTAMP(3) "
                                + "WHERE class_id = ? AND recording_id = ?",
                        session.classId(), session.recordingId());
            }
            return new RecordingStatus("READY", createPlaybackUrl(session.recordingObjectKey()), session.classStatus());
        } catch (S3Exception ex) {
            if (ex.statusCode() == 404 && "PROCESSING".equals(state)) {
                return resolveProcessingRecording(session);
            }
            if (ex.statusCode() == 404) {
                jdbc.update(
                        "UPDATE classroom_sessions SET recording_state = 'FAILED', updated_at = CURRENT_TIMESTAMP(3) "
                                + "WHERE class_id = ? AND recording_id = ?",
                        session.classId(), session.recordingId());
                return new RecordingStatus("FAILED", null, session.classStatus());
            }
            logger.error("Could not check the private recording object for class {}.", session.classId(), ex);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Cloud recording storage could not be checked.");
        } catch (SdkException ex) {
            logger.error("Could not check cloud recording storage for class {}.", session.classId(), ex);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Cloud recording storage is temporarily unavailable.");
        }
    }

    private RecordingStatus resolveProcessingRecording(ClassroomSession session) {
        if (session.egressId() == null || session.egressId().isBlank()) {
            markRecordingFailed(session);
            return new RecordingStatus("FAILED", null, session.classStatus());
        }

        Response<List<LivekitEgress.EgressInfo>> response;
        try {
            response = liveKitApi().getEgress().listEgress(roomName(session), session.egressId()).execute();
        } catch (IOException | RuntimeException ex) {
            logger.error("Could not check LiveKit recording status for class {}.", session.classId(), ex);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "The recording service status could not be checked.");
        }
        if (!response.isSuccessful() || response.body() == null) {
            logger.error("LiveKit could not report recording status for class {} (HTTP {}).", session.classId(), response.code());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "The recording service status could not be checked.");
        }

        boolean stillProcessing = response.body().stream()
                .filter(egress -> session.egressId().equals(egress.getEgressId()))
                .anyMatch(egress -> switch (egress.getStatus()) {
                    case EGRESS_COMPLETE, EGRESS_FAILED, EGRESS_ABORTED, EGRESS_LIMIT_REACHED -> false;
                    default -> true;
                });
        if (!stillProcessing) {
            markRecordingFailed(session);
            return new RecordingStatus("FAILED", null, session.classStatus());
        }
        return new RecordingStatus("PROCESSING", null, session.classStatus());
    }

    private void markRecordingFailed(ClassroomSession session) {
        jdbc.update(
                "UPDATE classroom_sessions SET recording_state = 'FAILED', updated_at = CURRENT_TIMESTAMP(3) "
                        + "WHERE class_id = ? AND recording_id = ? AND recording_state = 'PROCESSING'",
                session.classId(), session.recordingId());
    }

    private String createPlaybackUrl(String objectKey) {
        GetObjectRequest getObjectRequest = GetObjectRequest.builder()
                .bucket(s3Bucket)
                .key(objectKey)
                .responseContentType("video/mp4")
                .responseContentDisposition("inline; filename=\"class-recording.mp4\"")
                .build();
        try (S3Presigner presigner = createS3Presigner()) {
            PresignedGetObjectRequest request = presigner.presignGetObject(
                    GetObjectPresignRequest.builder()
                            .signatureDuration(Duration.ofSeconds(recordingUrlTtlSeconds))
                            .getObjectRequest(getObjectRequest)
                            .build());
            return request.url().toString();
        } catch (SdkException ex) {
            logger.error("Could not create a temporary playback URL for a classroom recording.", ex);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "A secure recording link could not be created.");
        }
    }

    private S3Client createS3Client() {
        S3ClientBuilder builder = S3Client.builder()
                .region(Region.of(s3Region))
                .credentialsProvider(StaticCredentialsProvider.create(AwsBasicCredentials.create(s3AccessKey, s3SecretKey)))
                .serviceConfiguration(S3Configuration.builder().pathStyleAccessEnabled(s3ForcePathStyle).build());
        if (!s3Endpoint.isBlank()) builder.endpointOverride(URI.create(s3Endpoint));
        return builder.build();
    }

    private S3Presigner createS3Presigner() {
        S3Presigner.Builder builder = S3Presigner.builder()
                .region(Region.of(s3Region))
                .credentialsProvider(StaticCredentialsProvider.create(AwsBasicCredentials.create(s3AccessKey, s3SecretKey)))
                .serviceConfiguration(S3Configuration.builder().pathStyleAccessEnabled(s3ForcePathStyle).build());
        if (!s3Endpoint.isBlank()) builder.endpointOverride(URI.create(s3Endpoint));
        return builder.build();
    }

    private LiveKitAPI liveKitApi() {
        requireLiveKitConfigured();
        LiveKitAPI current = liveKitApi;
        if (current == null) {
            synchronized (this) {
                current = liveKitApi;
                if (current == null) {
                    try {
                        liveKitApi = current = LiveKitAPI.createClient(liveKitUrl, liveKitApiKey, liveKitApiSecret);
                    } catch (IllegalArgumentException ex) {
                        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "LiveKit server configuration is invalid.");
                    }
                }
            }
        }
        return current;
    }

    private ClassroomSession requireAuthorizedSession(String classId, User actor) {
        ClassroomSession session = requireSession(classId);
        if (!canAccess(session, actor)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Classroom not found.");
        }
        return session;
    }

    private ClassroomSession requireSession(String classId) {
        ClassroomSession session = findSession(classId);
        if (session == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Classroom not found.");
        return session;
    }

    private ClassroomSession findSession(String classId) {
        if (classId == null || !classId.matches("[A-Za-z0-9._-]{1,64}")) return null;
        List<ClassroomSession> matches = jdbc.query(
                "SELECT " + CLASS_COLUMNS + " FROM classroom_sessions WHERE class_id = ?",
                (result, rowNum) -> mapSession(result.getString("class_id"), result.getString("institute_id"),
                        result.getString("course_id"), result.getString("course_name"), result.getString("topic"),
                        result.getString("batch_name"), result.getString("tutor_id"), result.getDate("class_date").toLocalDate(),
                        result.getString("class_time"), result.getInt("duration_minutes"), result.getString("class_status"),
                        result.getString("recording_id"), result.getString("egress_id"),
                        result.getString("recording_object_key"), result.getString("recording_state")),
                classId);
        return matches.isEmpty() ? null : matches.get(0);
    }

    private ClassroomSession mapSession(String classId, String instituteId, String courseId, String courseName,
                                        String topic, String batch, String tutorId, LocalDate date, String time,
                                        int duration, String status, String recordingId, String egressId,
                                        String objectKey, String recordingState) {
        return new ClassroomSession(classId, instituteId, courseId, courseName, topic, batch, tutorId,
                date, time, duration, status, recordingId, egressId, objectKey, recordingState);
    }

    private OnlineClass toOnlineClass(ClassroomSession session) {
        OnlineClass liveClass = new OnlineClass();
        liveClass.setId(session.classId());
        liveClass.setInstituteId(session.instituteId());
        liveClass.setCourseId(session.courseId());
        liveClass.setCourseName(session.courseName());
        liveClass.setBatch(session.batch());
        liveClass.setTopic(session.topic());
        liveClass.setTutorId(session.tutorId());
        liveClass.setTutorName(users.getUserById(session.tutorId())
                .map(user -> (user.getFirstName() + " " + user.getLastName()).trim())
                .orElse("Assigned tutor"));
        liveClass.setDate(session.classDate().toString());
        liveClass.setTime(session.classTime());
        liveClass.setEndTime(LocalTime.parse(session.classTime()).plusMinutes(session.durationMinutes()).toString());
        liveClass.setDurationMinutes(session.durationMinutes());
        liveClass.setMeetingPlatform("LearnSphere Live");
        liveClass.setMeetingLink("/classroom/" + session.classId());
        liveClass.setStatus(session.classStatus());
        liveClass.setRecorded("READY".equals(session.recordingState()));
        return liveClass;
    }

    private void authorizeScheduling(User actor, String instituteId, String tutorId) {
        if (!instituteId.equalsIgnoreCase(actor.getInstituteId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot schedule a classroom for another institute.");
        }
        if ("TUTOR".equalsIgnoreCase(actor.getRole())) {
            if (!actor.getId().equals(tutorId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tutors can only schedule their own classrooms.");
            }
            return;
        }
        if ("INSTITUTE_ADMIN".equalsIgnoreCase(actor.getRole())) {
            User tutor = users.getUserById(tutorId)
                    .filter(user -> "TUTOR".equalsIgnoreCase(user.getRole())
                            && "Active".equalsIgnoreCase(user.getStatus())
                            && instituteId.equalsIgnoreCase(user.getInstituteId()))
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose an active tutor in your institute."));
            return;
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only an institute administrator or assigned tutor can schedule a classroom.");
    }

    private boolean canAccess(ClassroomSession session, User actor) {
        if ("SUPER_ADMIN".equalsIgnoreCase(actor.getRole())) return true;
        if (!session.instituteId().equalsIgnoreCase(actor.getInstituteId())) return false;
        if ("INSTITUTE_ADMIN".equalsIgnoreCase(actor.getRole())) return true;
        if ("TUTOR".equalsIgnoreCase(actor.getRole())) return session.tutorId().equals(actor.getId());
        if ("STUDENT".equalsIgnoreCase(actor.getRole())) {
            return "All".equalsIgnoreCase(session.batch())
                    || session.batch().equalsIgnoreCase(actor.getBatch() == null ? "" : actor.getBatch().trim());
        }
        return false;
    }

    private boolean isHost(ClassroomSession session, User actor) {
        return ("TUTOR".equalsIgnoreCase(actor.getRole()) && session.tutorId().equals(actor.getId()))
                || ("INSTITUTE_ADMIN".equalsIgnoreCase(actor.getRole())
                && session.instituteId().equalsIgnoreCase(actor.getInstituteId()));
    }

    private void authorizeHost(ClassroomSession session, User actor) {
        if (!isHost(session, actor)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the assigned tutor or institute administrator can manage this classroom.");
        }
    }

    private String requiredInstitute(User actor) {
        String instituteId = actor.getInstituteId();
        if (instituteId == null || instituteId.isBlank() || "SYSTEM".equalsIgnoreCase(instituteId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "A classroom must belong to an institute or independent workspace.");
        }
        return instituteId.trim().toUpperCase();
    }

    private String roomName(ClassroomSession session) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest((session.instituteId() + ":" + session.classId()).getBytes(StandardCharsets.UTF_8));
            return "ls-" + HexFormat.of().formatHex(digest, 0, 16);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 is required to name classroom rooms.", ex);
        }
    }

    private String tenantFolder(String instituteId) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(instituteId.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest, 0, 12);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 is required to isolate recording storage paths.", ex);
        }
    }

    private String toWebSocketUrl(String configuredUrl) {
        if (configuredUrl.startsWith("wss://")) return configuredUrl;
        if (configuredUrl.startsWith("https://")) return "wss://" + configuredUrl.substring("https://".length());
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Set LIVEKIT_URL to the secure WebSocket URL from LiveKit Cloud.");
    }

    private void requireLiveKitConfigured() {
        if (liveKitUrl.isBlank() || liveKitApiKey.isBlank() || liveKitApiSecret.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "In-app classrooms are not configured. Set LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET on the backend.");
        }
        toWebSocketUrl(liveKitUrl);
    }

    private void requireS3Configured() {
        if (s3Bucket.isBlank() || s3Region.isBlank() || s3AccessKey.isBlank() || s3SecretKey.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Cloud recording storage is not configured. Set the RECORDING_S3_* backend environment variables.");
        }
        if (recordingUrlTtlSeconds < 60 || recordingUrlTtlSeconds > 3600) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "RECORDING_URL_TTL_SECONDS must be between 60 and 3600.");
        }
        if (!s3Endpoint.isBlank()) {
            try {
                URI endpoint = URI.create(s3Endpoint);
                if (!"https".equalsIgnoreCase(endpoint.getScheme()) || endpoint.getHost() == null
                        || endpoint.getUserInfo() != null || endpoint.getQuery() != null || endpoint.getFragment() != null) {
                    throw new IllegalArgumentException("Invalid S3 endpoint.");
                }
            } catch (IllegalArgumentException ex) {
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "RECORDING_S3_ENDPOINT must be a valid HTTPS endpoint.");
            }
        }
    }

    public record JoinCredentials(String serverUrl, String token, String roomName, boolean isInstructor, String recordingStatus) {}

    public record RecordingStatus(String status, String playbackUrl, String classStatus) {}

    private record ClassroomSession(
            String classId,
            String instituteId,
            String courseId,
            String courseName,
            String topic,
            String batch,
            String tutorId,
            LocalDate classDate,
            String classTime,
            int durationMinutes,
            String classStatus,
            String recordingId,
            String egressId,
            String recordingObjectKey,
            String recordingState) {
        private boolean matches(String institute, String course, String courseTitle, String classTopic, String classBatch,
                                String tutor, LocalDate date, LocalTime time, int duration) {
            return instituteId.equalsIgnoreCase(institute)
                    && courseId.equals(course)
                    && courseName.equals(courseTitle)
                    && topic.equals(classTopic)
                    && batch.equals(classBatch)
                    && tutorId.equals(tutor)
                    && classDate.equals(date)
                    && LocalTime.parse(classTime).equals(time)
                    && durationMinutes == duration;
        }
    }
}
