package com.learnsphere.controller;

import com.learnsphere.model.ClassroomRegistrationRequest;
import com.learnsphere.model.ClassroomUpdateRequest;
import com.learnsphere.model.OnlineClass;
import com.learnsphere.security.CurrentUserResolver;
import com.learnsphere.service.ClassroomService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.util.List;

@RestController
@RequestMapping("/classrooms")
public class ClassroomController {
    private final ClassroomService classrooms;
    private final CurrentUserResolver currentUserResolver;

    public ClassroomController(ClassroomService classrooms, CurrentUserResolver currentUserResolver) {
        this.classrooms = classrooms;
        this.currentUserResolver = currentUserResolver;
    }

    @GetMapping
    public ResponseEntity<List<OnlineClass>> getClasses(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        return ResponseEntity.ok(classrooms.getClasses(currentUserResolver.requireUser(authorization)));
    }

    @PostMapping
    public ResponseEntity<OnlineClass> registerClass(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @Valid @RequestBody ClassroomRegistrationRequest request) {
        return ResponseEntity.ok(classrooms.register(currentUserResolver.requireUser(authorization), request));
    }

    @PostMapping("/{classId}/token")
    public ResponseEntity<ClassroomService.JoinCredentials> joinClass(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String classId) {
        return ResponseEntity.ok(classrooms.createJoinCredentials(currentUserResolver.requireUser(authorization), classId));
    }

    @PatchMapping("/{classId}")
    public ResponseEntity<OnlineClass> updateStatus(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String classId,
            @Valid @RequestBody ClassroomUpdateRequest updates) {
        return ResponseEntity.ok(classrooms.updateClass(
                currentUserResolver.requireUser(authorization), classId, updates));
    }

    @PostMapping("/{classId}/recording/start")
    public ResponseEntity<ClassroomService.RecordingStatus> startRecording(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String classId) {
        return ResponseEntity.ok(classrooms.startRecording(currentUserResolver.requireUser(authorization), classId));
    }

    @PostMapping("/{classId}/recording/stop")
    public ResponseEntity<ClassroomService.RecordingStatus> stopRecording(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String classId) {
        return ResponseEntity.ok(classrooms.stopRecording(currentUserResolver.requireUser(authorization), classId));
    }

    @GetMapping("/{classId}/recording")
    public ResponseEntity<ClassroomService.RecordingStatus> getRecording(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String classId) {
        return ResponseEntity.ok(classrooms.getRecording(currentUserResolver.requireUser(authorization), classId));
    }
}
