package com.learnsphere.model;

public class StudyMaterial {
    private String id;
    private String instituteId;
    private String courseId;
    private String batch;
    private String moduleName;
    private String topicName;
    private String title;
    private String fileType; // "PDF", "PPT", "DOCX", "VIDEO", "ZIP"
    private String fileUrl;
    private String size;
    private String createdById;
    private String createdAt;

    public StudyMaterial() {}

    public StudyMaterial(String id, String instituteId, String courseId, String moduleName, String topicName, String title, String fileType, String fileUrl, String size) {
        this.id = id;
        this.instituteId = instituteId;
        this.courseId = courseId;
        this.moduleName = moduleName;
        this.topicName = topicName;
        this.title = title;
        this.fileType = fileType;
        this.fileUrl = fileUrl;
        this.size = size;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getInstituteId() { return instituteId; }
    public void setInstituteId(String instituteId) { this.instituteId = instituteId; }
    public String getCourseId() { return courseId; }
    public void setCourseId(String courseId) { this.courseId = courseId; }
    public String getBatch() { return batch; }
    public void setBatch(String batch) { this.batch = batch; }
    public String getModuleName() { return moduleName; }
    public void setModuleName(String moduleName) { this.moduleName = moduleName; }
    public String getTopicName() { return topicName; }
    public void setTopicName(String topicName) { this.topicName = topicName; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getFileType() { return fileType; }
    public void setFileType(String fileType) { this.fileType = fileType; }
    public String getFileUrl() { return fileUrl; }
    public void setFileUrl(String fileUrl) { this.fileUrl = fileUrl; }
    public String getSize() { return size; }
    public void setSize(String size) { this.size = size; }
    public String getCreatedById() { return createdById; }
    public void setCreatedById(String createdById) { this.createdById = createdById; }
    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}
