package com.learnsphere.service;

import com.learnsphere.model.ClassroomRegistrationRequest;
import com.learnsphere.model.User;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class ClassroomServiceTest {
    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
    private final UserService users = mock(UserService.class);
    private final ClassroomService classrooms = new ClassroomService(
            jdbc, users, "", "", "", "", "", "", "", "", false, 600);

    @Test
    void studentsCannotScheduleClassrooms() {
        User student = mock(User.class);
        when(student.getInstituteId()).thenReturn("ABC001");
        when(student.getRole()).thenReturn("STUDENT");

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> classrooms.register(student, request("tutor-1")));

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatusCode());
        verifyNoInteractions(jdbc);
    }

    @Test
    void tutorsCannotScheduleForAnotherTutor() {
        User tutor = mock(User.class);
        when(tutor.getId()).thenReturn("tutor-1");
        when(tutor.getInstituteId()).thenReturn("ABC001");
        when(tutor.getRole()).thenReturn("TUTOR");

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> classrooms.register(tutor, request("tutor-2")));

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatusCode());
        verifyNoInteractions(jdbc);
    }

    @Test
    void superAdminsCanBrowseClassroomsAcrossInstitutes() {
        User superAdmin = mock(User.class);
        when(superAdmin.getInstituteId()).thenReturn("SYSTEM");
        when(superAdmin.getRole()).thenReturn("SUPER_ADMIN");
        doReturn(List.of()).when(jdbc).query(anyString(), any(RowMapper.class), any(Object[].class));

        assertDoesNotThrow(() -> classrooms.getClasses(superAdmin));

        verify(jdbc).query(
                argThat(sql -> sql.contains("FROM classroom_sessions ORDER BY")
                        && !sql.contains("WHERE institute_id")),
                any(RowMapper.class),
                any(Object[].class));
    }

    private ClassroomRegistrationRequest request(String tutorId) {
        return new ClassroomRegistrationRequest(
                "class-1", "course-1", "Course", "Topic", "Batch A", tutorId,
                "2026-12-10", "10:00", 60);
    }
}
