package com.learnsphere.model;

public record InstituteProvisionResponse(
        Institute institute,
        User admin,
        String adminUsername,
        String temporaryPassword) {}
