package com.learnsphere.model;

import java.util.List;

public class OnlineClass {
    private String id;
    private String instituteId;
    private String courseName;
    private String courseId;
    private String batch;
    private String topic;
    private String tutorName;
    private String tutorId;
    private String date;
    private String time;
    private String endTime;
    private int durationMinutes;
    private String meetingPlatform; // "Google Meet", "Zoom", "Microsoft Teams"
    private String meetingLink;
    private String description;
    private String status; // "Scheduled", "Live", "Completed", "Cancelled"
    private boolean isRecorded;
    private String recordingUrl;
    private List<String> resources;

    public OnlineClass() {}

    public OnlineClass(String id, String instituteId, String courseName, String topic, String tutorName, String date, String time, int durationMinutes, String meetingPlatform, String meetingLink, String status) {
        this.id = id;
        this.instituteId = instituteId;
        this.courseName = courseName;
        this.topic = topic;
        this.tutorName = tutorName;
        this.date = date;
        this.time = time;
        this.durationMinutes = durationMinutes;
        this.meetingPlatform = meetingPlatform;
        this.meetingLink = meetingLink;
        this.status = status;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getInstituteId() { return instituteId; }
    public void setInstituteId(String instituteId) { this.instituteId = instituteId; }
    public String getCourseName() { return courseName; }
    public void setCourseName(String courseName) { this.courseName = courseName; }
    public String getCourseId() { return courseId; }
    public void setCourseId(String courseId) { this.courseId = courseId; }
    public String getBatch() { return batch; }
    public void setBatch(String batch) { this.batch = batch; }
    public String getTopic() { return topic; }
    public void setTopic(String topic) { this.topic = topic; }
    public String getTutorName() { return tutorName; }
    public void setTutorName(String tutorName) { this.tutorName = tutorName; }
    public String getTutorId() { return tutorId; }
    public void setTutorId(String tutorId) { this.tutorId = tutorId; }
    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }
    public String getTime() { return time; }
    public void setTime(String time) { this.time = time; }
    public String getEndTime() { return endTime; }
    public void setEndTime(String endTime) { this.endTime = endTime; }
    public int getDurationMinutes() { return durationMinutes; }
    public void setDurationMinutes(int durationMinutes) { this.durationMinutes = durationMinutes; }
    public String getMeetingPlatform() { return meetingPlatform; }
    public void setMeetingPlatform(String meetingPlatform) { this.meetingPlatform = meetingPlatform; }
    public String getMeetingLink() { return meetingLink; }
    public void setMeetingLink(String meetingLink) { this.meetingLink = meetingLink; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public boolean isRecorded() { return isRecorded; }
    public void setRecorded(boolean recorded) { isRecorded = recorded; }
    public String getRecordingUrl() { return recordingUrl; }
    public void setRecordingUrl(String recordingUrl) { this.recordingUrl = recordingUrl; }
    public List<String> getResources() { return resources; }
    public void setResources(List<String> resources) { this.resources = resources; }
}
