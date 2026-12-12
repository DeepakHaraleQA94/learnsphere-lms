package com.learnsphere.security;

import java.security.SecureRandom;

public final class TemporaryPasswordGenerator {
    private static final char[] CHARACTERS =
            "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%_-".toCharArray();
    private static final SecureRandom RANDOM = new SecureRandom();

    private TemporaryPasswordGenerator() {}

    public static String generate() {
        StringBuilder password = new StringBuilder(20);
        for (int i = 0; i < 20; i++) {
            password.append(CHARACTERS[RANDOM.nextInt(CHARACTERS.length)]);
        }
        return password.toString();
    }
}
