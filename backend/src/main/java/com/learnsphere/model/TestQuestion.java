package com.learnsphere.model;

import java.util.List;

public class TestQuestion {
    private String id;
    private String instituteId;
    private String courseId;
    private String createdById;
    private String topic;
    private String questionText;
    private String type; // "Multiple Choice", "True/False", "Coding", "Short Answer"
    private List<String> options;
    private int correctOptionIndex;
    private String explanation;
    private int marks;

    public TestQuestion() {}

    public TestQuestion(String id, String questionText, String type, List<String> options, int correctOptionIndex, String explanation, int marks) {
        this.id = id;
        this.questionText = questionText;
        this.type = type;
        this.options = options;
        this.correctOptionIndex = correctOptionIndex;
        this.explanation = explanation;
        this.marks = marks;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getInstituteId() { return instituteId; }
    public void setInstituteId(String instituteId) { this.instituteId = instituteId; }
    public String getCourseId() { return courseId; }
    public void setCourseId(String courseId) { this.courseId = courseId; }
    public String getCreatedById() { return createdById; }
    public void setCreatedById(String createdById) { this.createdById = createdById; }
    public String getTopic() { return topic; }
    public void setTopic(String topic) { this.topic = topic; }
    public String getQuestionText() { return questionText; }
    public void setQuestionText(String questionText) { this.questionText = questionText; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public List<String> getOptions() { return options; }
    public void setOptions(List<String> options) { this.options = options; }
    public int getCorrectOptionIndex() { return correctOptionIndex; }
    public void setCorrectOptionIndex(int correctOptionIndex) { this.correctOptionIndex = correctOptionIndex; }
    public String getExplanation() { return explanation; }
    public void setExplanation(String explanation) { this.explanation = explanation; }
    public int getMarks() { return marks; }
    public void setMarks(int marks) { this.marks = marks; }
}
