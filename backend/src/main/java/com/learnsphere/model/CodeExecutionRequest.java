package com.learnsphere.model;

public class CodeExecutionRequest {
    private String problemId;
    private String language; // "java", "python", "javascript", "c", "cpp", "sql"
    private String sourceCode;
    private String customInput;

    public CodeExecutionRequest() {}

    public String getProblemId() { return problemId; }
    public void setProblemId(String problemId) { this.problemId = problemId; }
    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }
    public String getSourceCode() { return sourceCode; }
    public void setSourceCode(String sourceCode) { this.sourceCode = sourceCode; }
    public String getCustomInput() { return customInput; }
    public void setCustomInput(String customInput) { this.customInput = customInput; }
}
