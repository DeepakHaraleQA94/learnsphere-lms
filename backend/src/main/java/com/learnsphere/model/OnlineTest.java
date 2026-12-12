package com.learnsphere.model;

import java.util.ArrayList;
import java.util.List;

public class OnlineTest {
    private String id;
    private String instituteId;
    private String courseId;
    private String batch;
    private String tutorId;
    private String category;
    private String technology;
    private String testName;
    private String courseName;
    private int durationMinutes;
    private int totalQuestions;
    private int maximumMarks;
    private int passingMarks;
    private String startDate;
    private String endDate;
    private boolean negativeMarking;
    private double negativeMarkRatio = 0.25;
    private boolean randomQuestions;
    private boolean publishedResults;
    private List<TestQuestion> questions = new ArrayList<>();

    public OnlineTest() {}

    public OnlineTest(String id, String instituteId, String testName, String courseName, int durationMinutes, int totalQuestions, int maximumMarks, int passingMarks) {
        this.id = id;
        this.instituteId = instituteId;
        this.testName = testName;
        this.courseName = courseName;
        this.durationMinutes = durationMinutes;
        this.totalQuestions = totalQuestions;
        this.maximumMarks = maximumMarks;
        this.passingMarks = passingMarks;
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
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getTechnology() { return technology; }
    public void setTechnology(String technology) { this.technology = technology; }
    public String getTestName() { return testName; }
    public void setTestName(String testName) { this.testName = testName; }
    public String getCourseName() { return courseName; }
    public void setCourseName(String courseName) { this.courseName = courseName; }
    public int getDurationMinutes() { return durationMinutes; }
    public void setDurationMinutes(int durationMinutes) { this.durationMinutes = durationMinutes; }
    public int getTotalQuestions() { return totalQuestions; }
    public void setTotalQuestions(int totalQuestions) { this.totalQuestions = totalQuestions; }
    public int getMaximumMarks() { return maximumMarks; }
    public void setMaximumMarks(int maximumMarks) { this.maximumMarks = maximumMarks; }
    public int getPassingMarks() { return passingMarks; }
    public void setPassingMarks(int passingMarks) { this.passingMarks = passingMarks; }
    public String getStartDate() { return startDate; }
    public void setStartDate(String startDate) { this.startDate = startDate; }
    public String getEndDate() { return endDate; }
    public void setEndDate(String endDate) { this.endDate = endDate; }
    public boolean isNegativeMarking() { return negativeMarking; }
    public void setNegativeMarking(boolean negativeMarking) { this.negativeMarking = negativeMarking; }
    public double getNegativeMarkRatio() { return negativeMarkRatio; }
    public void setNegativeMarkRatio(double negativeMarkRatio) { this.negativeMarkRatio = negativeMarkRatio; }
    public boolean isRandomQuestions() { return randomQuestions; }
    public void setRandomQuestions(boolean randomQuestions) { this.randomQuestions = randomQuestions; }
    public boolean isPublishedResults() { return publishedResults; }
    public void setPublishedResults(boolean publishedResults) { this.publishedResults = publishedResults; }
    public List<TestQuestion> getQuestions() { return questions; }
    public void setQuestions(List<TestQuestion> questions) { this.questions = questions; }
}
