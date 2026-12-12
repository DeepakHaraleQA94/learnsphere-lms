package com.learnsphere.model;

import java.util.List;

public class CodeExecutionResult {
    private String compilationStatus; // "Successful", "Error"
    private String compilerOutput;
    private String executionTime; // "0.12 sec"
    private String memoryUsage;
    private String sandboxMode;
    private String previewHtml;
    private String status; // "PASSED", "FAILED", "COMPILATION_ERROR"
    private int totalTestCases;
    private int passedTestCases;
    private String userOutput;
    private String expectedOutput;
    private List<TestCaseResult> testCaseResults;

    public static class TestCaseResult {
        private String testCaseId;
        private boolean passed;
        private String input;
        private String expectedOutput;
        private String actualOutput;
        private boolean hidden;

        public TestCaseResult() {}
        public TestCaseResult(String testCaseId, boolean passed, String input, String expectedOutput, String actualOutput) {
            this(testCaseId, passed, input, expectedOutput, actualOutput, false);
        }
        public TestCaseResult(String testCaseId, boolean passed, String input, String expectedOutput, String actualOutput, boolean hidden) {
            this.testCaseId = testCaseId;
            this.passed = passed;
            this.input = input;
            this.expectedOutput = expectedOutput;
            this.actualOutput = actualOutput;
            this.hidden = hidden;
        }
        public String getTestCaseId() { return testCaseId; }
        public void setTestCaseId(String testCaseId) { this.testCaseId = testCaseId; }
        public boolean isPassed() { return passed; }
        public void setPassed(boolean passed) { this.passed = passed; }
        public String getInput() { return input; }
        public void setInput(String input) { this.input = input; }
        public String getExpectedOutput() { return expectedOutput; }
        public void setExpectedOutput(String expectedOutput) { this.expectedOutput = expectedOutput; }
        public String getActualOutput() { return actualOutput; }
        public void setActualOutput(String actualOutput) { this.actualOutput = actualOutput; }
        public boolean isHidden() { return hidden; }
        public void setHidden(boolean hidden) { this.hidden = hidden; }
    }

    public CodeExecutionResult() {}

    public String getCompilationStatus() { return compilationStatus; }
    public void setCompilationStatus(String compilationStatus) { this.compilationStatus = compilationStatus; }
    public String getCompilerOutput() { return compilerOutput; }
    public void setCompilerOutput(String compilerOutput) { this.compilerOutput = compilerOutput; }
    public String getExecutionTime() { return executionTime; }
    public void setExecutionTime(String executionTime) { this.executionTime = executionTime; }
    public String getMemoryUsage() { return memoryUsage; }
    public void setMemoryUsage(String memoryUsage) { this.memoryUsage = memoryUsage; }
    public String getSandboxMode() { return sandboxMode; }
    public void setSandboxMode(String sandboxMode) { this.sandboxMode = sandboxMode; }
    public String getPreviewHtml() { return previewHtml; }
    public void setPreviewHtml(String previewHtml) { this.previewHtml = previewHtml; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public int getTotalTestCases() { return totalTestCases; }
    public void setTotalTestCases(int totalTestCases) { this.totalTestCases = totalTestCases; }
    public int getPassedTestCases() { return passedTestCases; }
    public void setPassedTestCases(int passedTestCases) { this.passedTestCases = passedTestCases; }
    public String getUserOutput() { return userOutput; }
    public void setUserOutput(String userOutput) { this.userOutput = userOutput; }
    public String getExpectedOutput() { return expectedOutput; }
    public void setExpectedOutput(String expectedOutput) { this.expectedOutput = expectedOutput; }
    public List<TestCaseResult> getTestCaseResults() { return testCaseResults; }
    public void setTestCaseResults(List<TestCaseResult> testCaseResults) { this.testCaseResults = testCaseResults; }
}
