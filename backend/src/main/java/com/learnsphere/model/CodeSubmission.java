package com.learnsphere.model;

public class CodeSubmission {
    private String id;
    private String studentId;
    private String studentName;
    private String problemId;
    private String problemTitle;
    private String language;
    private String sourceCode;
    private String status;
    private int passedTestCases;
    private int totalTestCases;
    private String executionTime;
    private String timestamp;

    public CodeSubmission() {}

    public CodeSubmission(String id, String studentId, String studentName, String problemId, String problemTitle, String language, String sourceCode, String status, int passedTestCases, int totalTestCases, String executionTime, String timestamp) {
        this.id = id;
        this.studentId = studentId;
        this.studentName = studentName;
        this.problemId = problemId;
        this.problemTitle = problemTitle;
        this.language = language;
        this.sourceCode = sourceCode;
        this.status = status;
        this.passedTestCases = passedTestCases;
        this.totalTestCases = totalTestCases;
        this.executionTime = executionTime;
        this.timestamp = timestamp;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getStudentId() { return studentId; }
    public void setStudentId(String studentId) { this.studentId = studentId; }
    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }
    public String getProblemId() { return problemId; }
    public void setProblemId(String problemId) { this.problemId = problemId; }
    public String getProblemTitle() { return problemTitle; }
    public void setProblemTitle(String problemTitle) { this.problemTitle = problemTitle; }
    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }
    public String getSourceCode() { return sourceCode; }
    public void setSourceCode(String sourceCode) { this.sourceCode = sourceCode; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public int getPassedTestCases() { return passedTestCases; }
    public void setPassedTestCases(int passedTestCases) { this.passedTestCases = passedTestCases; }
    public int getTotalTestCases() { return totalTestCases; }
    public void setTotalTestCases(int totalTestCases) { this.totalTestCases = totalTestCases; }
    public String getExecutionTime() { return executionTime; }
    public void setExecutionTime(String executionTime) { this.executionTime = executionTime; }
    public String getTimestamp() { return timestamp; }
    public void setTimestamp(String timestamp) { this.timestamp = timestamp; }
}
