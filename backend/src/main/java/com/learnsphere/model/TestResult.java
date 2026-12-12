package com.learnsphere.model;

public class TestResult {
    private String id;
    private String testId;
    private String studentId;
    private String studentName;
    private int score;
    private int maximumMarks;
    private int percentage;
    private int correctCount;
    private int wrongCount;
    private String status; // "PASSED", "FAILED"

    public TestResult() {}

    public TestResult(String id, String testId, String studentId, String studentName, int score, int maximumMarks, int correctCount, int wrongCount, String status) {
        this.id = id;
        this.testId = testId;
        this.studentId = studentId;
        this.studentName = studentName;
        this.score = score;
        this.maximumMarks = maximumMarks;
        this.percentage = (int) Math.round(((double) score / maximumMarks) * 100);
        this.correctCount = correctCount;
        this.wrongCount = wrongCount;
        this.status = status;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getTestId() { return testId; }
    public void setTestId(String testId) { this.testId = testId; }
    public String getStudentId() { return studentId; }
    public void setStudentId(String studentId) { this.studentId = studentId; }
    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }
    public int getScore() { return score; }
    public void setScore(int score) { this.score = score; }
    public int getMaximumMarks() { return maximumMarks; }
    public void setMaximumMarks(int maximumMarks) { this.maximumMarks = maximumMarks; }
    public int getPercentage() { return percentage; }
    public void setPercentage(int percentage) { this.percentage = percentage; }
    public int getCorrectCount() { return correctCount; }
    public void setCorrectCount(int correctCount) { this.correctCount = correctCount; }
    public int getWrongCount() { return wrongCount; }
    public void setWrongCount(int wrongCount) { this.wrongCount = wrongCount; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
