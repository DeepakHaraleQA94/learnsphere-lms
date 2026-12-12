package com.learnsphere.model;

public class TestCase {
    private String id;
    private String input;
    private String expectedOutput;
    private boolean isHidden;

    public TestCase() {}

    public TestCase(String id, String input, String expectedOutput, boolean isHidden) {
        this.id = id;
        this.input = input;
        this.expectedOutput = expectedOutput;
        this.isHidden = isHidden;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getInput() { return input; }
    public void setInput(String input) { this.input = input; }
    public String getExpectedOutput() { return expectedOutput; }
    public void setExpectedOutput(String expectedOutput) { this.expectedOutput = expectedOutput; }
    public boolean isHidden() { return isHidden; }
    public void setHidden(boolean hidden) { isHidden = hidden; }
}
