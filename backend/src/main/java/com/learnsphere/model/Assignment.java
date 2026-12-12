package com.learnsphere.model;

import java.util.ArrayList;
import java.util.List;

public class Assignment {
    private String id;
    private String instituteId;
    private String courseId;
    private String batch;
    private String tutorId;
    private String instructions;
    private String submissionType;
    private String evaluationMethod;
    private String latePolicy;
    private String startDate;
    private String title;
    private String courseName;
    private String topic;
    private String description;
    private String dueDate;
    private int maxMarks;
    private String attachmentUrl;
    private List<AssignmentSubmission> submissions = new ArrayList<>();

    public Assignment() {}

    public Assignment(String id, String instituteId, String title, String courseName, String topic, String description, String dueDate, int maxMarks, String attachmentUrl) {
        this.id = id;
        this.instituteId = instituteId;
        this.title = title;
        this.courseName = courseName;
        this.topic = topic;
        this.description = description;
        this.dueDate = dueDate;
        this.maxMarks = maxMarks;
        this.attachmentUrl = attachmentUrl;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getInstituteId() { return instituteId; }
    public void setInstituteId(String instituteId) { this.instituteId = instituteId; }
    public String getCourseId() { return courseId; }
    public void setCourseId(String courseId) { this.courseId = courseId; }
    public String getBatch() { return batch; }
    public void setBatch(String batch) { this.batch = batch; }
    public String getTutorId() { return tutorId; }
    public void setTutorId(String tutorId) { this.tutorId = tutorId; }
    public String getInstructions() { return instructions; }
    public void setInstructions(String instructions) { this.instructions = instructions; }
    public String getSubmissionType() { return submissionType; }
    public void setSubmissionType(String submissionType) { this.submissionType = submissionType; }
    public String getEvaluationMethod() { return evaluationMethod; }
    public void setEvaluationMethod(String evaluationMethod) { this.evaluationMethod = evaluationMethod; }
    public String getLatePolicy() { return latePolicy; }
    public void setLatePolicy(String latePolicy) { this.latePolicy = latePolicy; }
    public String getStartDate() { return startDate; }
    public void setStartDate(String startDate) { this.startDate = startDate; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getCourseName() { return courseName; }
    public void setCourseName(String courseName) { this.courseName = courseName; }
    public String getTopic() { return topic; }
    public void setTopic(String topic) { this.topic = topic; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getDueDate() { return dueDate; }
    public void setDueDate(String dueDate) { this.dueDate = dueDate; }
    public int getMaxMarks() { return maxMarks; }
    public void setMaxMarks(int maxMarks) { this.maxMarks = maxMarks; }
    public String getAttachmentUrl() { return attachmentUrl; }
    public void setAttachmentUrl(String attachmentUrl) { this.attachmentUrl = attachmentUrl; }
    public List<AssignmentSubmission> getSubmissions() { return submissions; }
    public void setSubmissions(List<AssignmentSubmission> submissions) { this.submissions = submissions; }
}
