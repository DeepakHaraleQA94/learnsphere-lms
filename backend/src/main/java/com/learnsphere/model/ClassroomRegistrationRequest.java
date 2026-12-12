package com.learnsphere.model;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ClassroomRegistrationRequest(
        @NotBlank @Size(max = 64) String classId,
        @NotBlank @Size(max = 64) String courseId,
        @NotBlank @Size(max = 200) String courseName,
        @NotBlank @Size(max = 200) String topic,
        @NotBlank @Size(max = 120) String batch,
        @NotBlank @Size(max = 64) String tutorId,
        @NotBlank @Size(max = 10) String date,
        @NotBlank @Size(max = 8) String time,
        @Min(1) @Max(600) int durationMinutes) {
}
