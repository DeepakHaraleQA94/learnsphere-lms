package com.learnsphere.model;

import java.util.ArrayList;
import java.util.List;

public class AiInterviewSession {
    private String id;
    private String instituteId;
    private String studentId;
    private String studentName;
    private String jobRole;
    private String experienceLevel;
    private String interviewMode;
    private int durationMinutes;
    private int targetQuestionCount;
    private String startedAt;
    private String interviewType; // "Communication", "Technical", "Communication + Technical"
    private String technology; // "Java", "Python", "React", etc.
    private String difficulty; // "Beginner", "Intermediate", "Advanced"
    private String status; // "In_Progress", "Completed"
    private int currentQuestionIndex;
    private List<AiQuestion> questions = new ArrayList<>();
    private AiEvaluationReport report;

    public AiInterviewSession() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getInstituteId() { return instituteId; }
    public void setInstituteId(String instituteId) { this.instituteId = instituteId; }
    public String getStudentId() { return studentId; }
    public void setStudentId(String studentId) { this.studentId = studentId; }
    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }
    public String getJobRole() { return jobRole; }
    public void setJobRole(String jobRole) { this.jobRole = jobRole; }
    public String getExperienceLevel() { return experienceLevel; }
    public void setExperienceLevel(String experienceLevel) { this.experienceLevel = experienceLevel; }
    public String getInterviewMode() { return interviewMode; }
    public void setInterviewMode(String interviewMode) { this.interviewMode = interviewMode; }
    public int getDurationMinutes() { return durationMinutes; }
    public void setDurationMinutes(int durationMinutes) { this.durationMinutes = durationMinutes; }
    public int getTargetQuestionCount() { return targetQuestionCount; }
    public void setTargetQuestionCount(int targetQuestionCount) { this.targetQuestionCount = targetQuestionCount; }
    public String getStartedAt() { return startedAt; }
    public void setStartedAt(String startedAt) { this.startedAt = startedAt; }
    public String getInterviewType() { return interviewType; }
    public void setInterviewType(String interviewType) { this.interviewType = interviewType; }
    public String getTechnology() { return technology; }
    public void setTechnology(String technology) { this.technology = technology; }
    public String getDifficulty() { return difficulty; }
    public void setDifficulty(String difficulty) { this.difficulty = difficulty; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public int getCurrentQuestionIndex() { return currentQuestionIndex; }
    public void setCurrentQuestionIndex(int currentQuestionIndex) { this.currentQuestionIndex = currentQuestionIndex; }
    public List<AiQuestion> getQuestions() { return questions; }
    public void setQuestions(List<AiQuestion> questions) { this.questions = questions; }
    public AiEvaluationReport getReport() { return report; }
    public void setReport(AiEvaluationReport report) { this.report = report; }
}
