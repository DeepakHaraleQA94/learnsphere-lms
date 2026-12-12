package com.learnsphere.model;

import java.util.List;

public class Course {
    private String id;
    private String instituteId;
    private String name;
    private String code;
    private String description;
    private String category;
    private String duration;
    private String level; // "Beginner", "Intermediate", "Beginner ? Advanced"
    private String tutorName;
    private String tutorId;
    private String startDate;
    private String endDate;
    private String thumbnail;
    private String status; // "Active", "Archived"
    private List<String> modules;
    private int enrolledStudentsCount;

    public Course() {}

    public Course(String id, String instituteId, String name, String code, String description, String category, String duration, String level, String tutorName, List<String> modules) {
        this.id = id;
        this.instituteId = instituteId;
        this.name = name;
        this.code = code;
        this.description = description;
        this.category = category;
        this.duration = duration;
        this.level = level;
        this.tutorName = tutorName;
        this.modules = modules;
        this.status = "Active";
        this.enrolledStudentsCount = 45;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getInstituteId() { return instituteId; }
    public void setInstituteId(String instituteId) { this.instituteId = instituteId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getDuration() { return duration; }
    public void setDuration(String duration) { this.duration = duration; }
    public String getLevel() { return level; }
    public void setLevel(String level) { this.level = level; }
    public String getTutorName() { return tutorName; }
    public void setTutorName(String tutorName) { this.tutorName = tutorName; }
    public String getTutorId() { return tutorId; }
    public void setTutorId(String tutorId) { this.tutorId = tutorId; }
    public String getStartDate() { return startDate; }
    public void setStartDate(String startDate) { this.startDate = startDate; }
    public String getEndDate() { return endDate; }
    public void setEndDate(String endDate) { this.endDate = endDate; }
    public String getThumbnail() { return thumbnail; }
    public void setThumbnail(String thumbnail) { this.thumbnail = thumbnail; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public List<String> getModules() { return modules; }
    public void setModules(List<String> modules) { this.modules = modules; }
    public int getEnrolledStudentsCount() { return enrolledStudentsCount; }
    public void setEnrolledStudentsCount(int enrolledStudentsCount) { this.enrolledStudentsCount = enrolledStudentsCount; }
}
