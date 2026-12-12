package com.learnsphere.model;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

public class PracticeProblem {
    private String id;
    private String title;
    private String difficulty; // "Easy", "Medium", "Hard"
    private String description;
    private String inputFormat;
    private String outputFormat;
    private String sampleInput;
    private String sampleOutput;
    private String language; // "java", "python", "javascript", "cpp", "c", "sql"
    private String category;
    private Map<String, String> starterCodeTemplates; // language -> template
    private List<TestCase> testCases = new ArrayList<>();

    public PracticeProblem() {}

    public PracticeProblem(String id, String title, String difficulty, String description, String sampleInput, String sampleOutput) {
        this.id = id;
        this.title = title;
        this.difficulty = difficulty;
        this.description = description;
        this.sampleInput = sampleInput;
        this.sampleOutput = sampleOutput;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDifficulty() { return difficulty; }
    public void setDifficulty(String difficulty) { this.difficulty = difficulty; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getInputFormat() { return inputFormat; }
    public void setInputFormat(String inputFormat) { this.inputFormat = inputFormat; }
    public String getOutputFormat() { return outputFormat; }
    public void setOutputFormat(String outputFormat) { this.outputFormat = outputFormat; }
    public String getSampleInput() { return sampleInput; }
    public void setSampleInput(String sampleInput) { this.sampleInput = sampleInput; }
    public String getSampleOutput() { return sampleOutput; }
    public void setSampleOutput(String sampleOutput) { this.sampleOutput = sampleOutput; }
    public Map<String, String> getStarterCodeTemplates() { return starterCodeTemplates; }
    public void setStarterCodeTemplates(Map<String, String> starterCodeTemplates) { this.starterCodeTemplates = starterCodeTemplates; }
    public List<TestCase> getTestCases() { return testCases; }
    public void setTestCases(List<TestCase> testCases) { this.testCases = testCases; }
    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
}
