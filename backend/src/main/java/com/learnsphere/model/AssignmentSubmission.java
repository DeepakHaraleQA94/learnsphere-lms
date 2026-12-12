package com.learnsphere.model;

public class AssignmentSubmission {
    private String id;
    private String assignmentId;
    private String studentId;
    private String studentName;
    private String submissionDate;
    private String submissionType;
    private String fileUrl;
    private String fileName;
    private String githubRepoUrl;
    private String githubCommitOrPrUrl;
    private String externalProjectUrl;
    private String codeContent;
    private String textAnswer;
    private String status; // "Submitted", "Graded", "Pending"
    private Integer marks;
    private String remarks;

    public AssignmentSubmission() {}

    public AssignmentSubmission(String id, String assignmentId, String studentId, String studentName, String submissionDate, String fileName, String status, Integer marks, String remarks) {
        this.id = id;
        this.assignmentId = assignmentId;
        this.studentId = studentId;
        this.studentName = studentName;
        this.submissionDate = submissionDate;
        this.fileName = fileName;
        this.status = status;
        this.marks = marks;
        this.remarks = remarks;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getAssignmentId() { return assignmentId; }
    public void setAssignmentId(String assignmentId) { this.assignmentId = assignmentId; }
    public String getStudentId() { return studentId; }
    public void setStudentId(String studentId) { this.studentId = studentId; }
    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }
    public String getSubmissionDate() { return submissionDate; }
    public void setSubmissionDate(String submissionDate) { this.submissionDate = submissionDate; }
    public String getSubmissionType() { return submissionType; }
    public void setSubmissionType(String submissionType) { this.submissionType = submissionType; }
    public String getFileUrl() { return fileUrl; }
    public void setFileUrl(String fileUrl) { this.fileUrl = fileUrl; }
    public String getFileName() { return fileName; }
    public void setFileName(String fileName) { this.fileName = fileName; }
    public String getGithubRepoUrl() { return githubRepoUrl; }
    public void setGithubRepoUrl(String githubRepoUrl) { this.githubRepoUrl = githubRepoUrl; }
    public String getGithubCommitOrPrUrl() { return githubCommitOrPrUrl; }
    public void setGithubCommitOrPrUrl(String githubCommitOrPrUrl) { this.githubCommitOrPrUrl = githubCommitOrPrUrl; }
    public String getExternalProjectUrl() { return externalProjectUrl; }
    public void setExternalProjectUrl(String externalProjectUrl) { this.externalProjectUrl = externalProjectUrl; }
    public String getCodeContent() { return codeContent; }
    public void setCodeContent(String codeContent) { this.codeContent = codeContent; }
    public String getTextAnswer() { return textAnswer; }
    public void setTextAnswer(String textAnswer) { this.textAnswer = textAnswer; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Integer getMarks() { return marks; }
    public void setMarks(Integer marks) { this.marks = marks; }
    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }
}
