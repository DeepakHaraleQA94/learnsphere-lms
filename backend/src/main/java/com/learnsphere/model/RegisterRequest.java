package com.learnsphere.model;

import java.util.List;

public class RegisterRequest {
    private String firstName;
    private String lastName;
    private String email;
    private String password;
    private String username;
    private String mobile;
    private String role; // "STUDENT", "TUTOR", "INSTITUTE_ADMIN"
    private String instituteId;
    private String instituteCode;
    private String qualification;
    private String specialization;
    private String experience;
    private String courseEnrolled;
    private String batch;
    private List<String> skills;
    private String avatar;

    public RegisterRequest() {}

    public String getFirstName() { return firstName; }
    public void setFirstName(String firstName) { this.firstName = firstName; }

    public String getLastName() { return lastName; }
    public void setLastName(String lastName) { this.lastName = lastName; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getMobile() { return mobile; }
    public void setMobile(String mobile) { this.mobile = mobile; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public String getInstituteId() { 
        return instituteId != null && !instituteId.isBlank() ? instituteId : instituteCode; 
    }
    public void setInstituteId(String instituteId) { this.instituteId = instituteId; }

    public String getInstituteCode() { return instituteCode; }
    public void setInstituteCode(String instituteCode) { this.instituteCode = instituteCode; }

    public String getQualification() { return qualification; }
    public void setQualification(String qualification) { this.qualification = qualification; }

    public String getSpecialization() { return specialization; }
    public void setSpecialization(String specialization) { this.specialization = specialization; }

    public String getExperience() { return experience; }
    public void setExperience(String experience) { this.experience = experience; }

    public String getCourseEnrolled() { return courseEnrolled; }
    public void setCourseEnrolled(String courseEnrolled) { this.courseEnrolled = courseEnrolled; }

    public String getBatch() { return batch; }
    public void setBatch(String batch) { this.batch = batch; }

    public List<String> getSkills() { return skills; }
    public void setSkills(List<String> skills) { this.skills = skills; }

    public String getAvatar() { return avatar; }
    public void setAvatar(String avatar) { this.avatar = avatar; }
}
