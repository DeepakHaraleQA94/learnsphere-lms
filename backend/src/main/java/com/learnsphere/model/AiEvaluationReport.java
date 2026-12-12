package com.learnsphere.model;

import java.util.List;
import java.util.Map;

public class AiEvaluationReport {
    private String id;
    private String candidateName;
    private String jobRole;
    private String experienceLevel;
    private String technology;
    private String interviewType;
    private String difficulty;
    private String duration; // "24 Minutes"
    private int communicationScore; // e.g. 82
    private int technicalScore; // e.g. 78
    private int problemSolvingScore; // e.g. 75
    private int confidenceScore; // e.g. 80
    private int grammarScore; // e.g. 85
    private int clarityScore; // e.g. 80
    private double practicalScore;
    private int overallScore; // e.g. 79
    private double responseCoveragePercent;
    private String assessmentMethod;
    private Map<String, Double> rubricWeights;
    private String recommendation; // "GOOD TO PROCEED", "NEEDS IMPROVEMENT"
    private List<String> pros;
    private List<String> cons;
    private List<String> strengths;
    private List<String> areasToImprove;
    private List<String> suggestedTopics;
    private String summary;

    public AiEvaluationReport() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getCandidateName() { return candidateName; }
    public void setCandidateName(String candidateName) { this.candidateName = candidateName; }
    public String getJobRole() { return jobRole; }
    public void setJobRole(String jobRole) { this.jobRole = jobRole; }
    public String getExperienceLevel() { return experienceLevel; }
    public void setExperienceLevel(String experienceLevel) { this.experienceLevel = experienceLevel; }
    public String getTechnology() { return technology; }
    public void setTechnology(String technology) { this.technology = technology; }
    public String getInterviewType() { return interviewType; }
    public void setInterviewType(String interviewType) { this.interviewType = interviewType; }
    public String getDifficulty() { return difficulty; }
    public void setDifficulty(String difficulty) { this.difficulty = difficulty; }
    public String getDuration() { return duration; }
    public void setDuration(String duration) { this.duration = duration; }
    public int getCommunicationScore() { return communicationScore; }
    public void setCommunicationScore(int communicationScore) { this.communicationScore = communicationScore; }
    public int getTechnicalScore() { return technicalScore; }
    public void setTechnicalScore(int technicalScore) { this.technicalScore = technicalScore; }
    public int getProblemSolvingScore() { return problemSolvingScore; }
    public void setProblemSolvingScore(int problemSolvingScore) { this.problemSolvingScore = problemSolvingScore; }
    public int getConfidenceScore() { return confidenceScore; }
    public void setConfidenceScore(int confidenceScore) { this.confidenceScore = confidenceScore; }
    public int getGrammarScore() { return grammarScore; }
    public void setGrammarScore(int grammarScore) { this.grammarScore = grammarScore; }
    public int getClarityScore() { return clarityScore; }
    public void setClarityScore(int clarityScore) { this.clarityScore = clarityScore; }
    public double getPracticalScore() { return practicalScore; }
    public void setPracticalScore(double practicalScore) { this.practicalScore = practicalScore; }
    public int getOverallScore() { return overallScore; }
    public void setOverallScore(int overallScore) { this.overallScore = overallScore; }
    public double getResponseCoveragePercent() { return responseCoveragePercent; }
    public void setResponseCoveragePercent(double responseCoveragePercent) { this.responseCoveragePercent = responseCoveragePercent; }
    public String getAssessmentMethod() { return assessmentMethod; }
    public void setAssessmentMethod(String assessmentMethod) { this.assessmentMethod = assessmentMethod; }
    public Map<String, Double> getRubricWeights() { return rubricWeights; }
    public void setRubricWeights(Map<String, Double> rubricWeights) { this.rubricWeights = rubricWeights; }
    public String getRecommendation() { return recommendation; }
    public void setRecommendation(String recommendation) { this.recommendation = recommendation; }
    public List<String> getPros() { return pros; }
    public void setPros(List<String> pros) { this.pros = pros; }
    public List<String> getCons() { return cons; }
    public void setCons(List<String> cons) { this.cons = cons; }
    public List<String> getStrengths() { return strengths; }
    public void setStrengths(List<String> strengths) { this.strengths = strengths; }
    public List<String> getAreasToImprove() { return areasToImprove; }
    public void setAreasToImprove(List<String> areasToImprove) { this.areasToImprove = areasToImprove; }
    public List<String> getSuggestedTopics() { return suggestedTopics; }
    public void setSuggestedTopics(List<String> suggestedTopics) { this.suggestedTopics = suggestedTopics; }
    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; }
}
