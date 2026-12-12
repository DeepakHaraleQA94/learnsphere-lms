package com.learnsphere.model;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

public record ClassroomUpdateRequest(
        @Size(max = 16) String status,
        @Size(max = 10) String date,
        @Size(max = 8) String time,
        @Min(1) @Max(600) Integer durationMinutes) {
}
