package com.learnsphere.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public class AiQuestion {
    private String id;
    private int order;
    private String category; // "COMMUNICATION", "TECHNICAL"
    private String questionText;
    private boolean isFollowUp;
    private String parentQuestionId;
    private List<String> expectedKeyPoints;
    private String studentResponse;
    private String audioTranscript;
    private int responseScore;
    private String feedback;
    private String idealAnswer;

    public AiQuestion() {}

    public AiQuestion(String id, int order, String category, String questionText) {
        this.id = id;
        this.order = order;
        this.category = category;
        this.questionText = questionText;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public int getOrder() { return order; }
    public void setOrder(int order) { this.order = order; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getQuestionText() { return questionText; }
    public void setQuestionText(String questionText) { this.questionText = questionText; }
    @JsonProperty("isFollowUp")
    public boolean isFollowUp() { return isFollowUp; }
    @JsonProperty("isFollowUp")
    public void setFollowUp(boolean followUp) { isFollowUp = followUp; }
    public String getParentQuestionId() { return parentQuestionId; }
    public void setParentQuestionId(String parentQuestionId) { this.parentQuestionId = parentQuestionId; }
    public List<String> getExpectedKeyPoints() { return expectedKeyPoints; }
    public void setExpectedKeyPoints(List<String> expectedKeyPoints) { this.expectedKeyPoints = expectedKeyPoints; }
    public String getStudentResponse() { return studentResponse; }
    public void setStudentResponse(String studentResponse) { this.studentResponse = studentResponse; }
    public String getAudioTranscript() { return audioTranscript; }
    public void setAudioTranscript(String audioTranscript) { this.audioTranscript = audioTranscript; }
    public int getResponseScore() { return responseScore; }
    public void setResponseScore(int responseScore) { this.responseScore = responseScore; }
    public String getFeedback() { return feedback; }
    public void setFeedback(String feedback) { this.feedback = feedback; }
    public String getIdealAnswer() { return idealAnswer; }
    public void setIdealAnswer(String idealAnswer) { this.idealAnswer = idealAnswer; }
}
