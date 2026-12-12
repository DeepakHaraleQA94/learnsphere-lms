package com.learnsphere.model;

import java.time.LocalDate;

public class Institute {
    private String id;
    private String name;
    private String code;
    private String type;
    private String email;
    private String mobile;
    private String city;
    private String state;
    private String adminName;
    private String adminEmail;
    private String plan;
    private LocalDate startDate;
    private LocalDate endDate;
    private String status; // "Active", "Inactive"
    private int studentsCount;
    private int tutorsCount;
    private int coursesCount;
    private int studentQuota;
    private int tutorQuota;

    public Institute() {}

    public Institute(String id, String name, String code, String type, String email, String mobile, String city, String state, String adminName, String adminEmail, String plan, String status, int studentsCount, int tutorsCount, int coursesCount) {
        this.id = id;
        this.name = name;
        this.code = code;
        this.type = type;
        this.email = email;
        this.mobile = mobile;
        this.city = city;
        this.state = state;
        this.adminName = adminName;
        this.adminEmail = adminEmail;
        this.plan = plan;
        this.startDate = LocalDate.now();
        this.endDate = LocalDate.now().plusYears(1);
        this.status = status;
        this.studentsCount = studentsCount;
        this.tutorsCount = tutorsCount;
        this.coursesCount = coursesCount;
    }

    // Getters and Setters
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getMobile() { return mobile; }
    public void setMobile(String mobile) { this.mobile = mobile; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getState() { return state; }
    public void setState(String state) { this.state = state; }
    public String getAdminName() { return adminName; }
    public void setAdminName(String adminName) { this.adminName = adminName; }
    public String getAdminEmail() { return adminEmail; }
    public void setAdminEmail(String adminEmail) { this.adminEmail = adminEmail; }
    public String getPlan() { return plan; }
    public void setPlan(String plan) { this.plan = plan; }
    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }
    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public int getStudentsCount() { return studentsCount; }
    public void setStudentsCount(int studentsCount) { this.studentsCount = studentsCount; }
    public int getTutorsCount() { return tutorsCount; }
    public void setTutorsCount(int tutorsCount) { this.tutorsCount = tutorsCount; }
    public int getCoursesCount() { return coursesCount; }
    public void setCoursesCount(int coursesCount) { this.coursesCount = coursesCount; }
    public int getStudentQuota() { return studentQuota; }
    public void setStudentQuota(int studentQuota) { this.studentQuota = studentQuota; }
    public int getTutorQuota() { return tutorQuota; }
    public void setTutorQuota(int tutorQuota) { this.tutorQuota = tutorQuota; }
}
