package com.learnsphere.security;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class TemporaryPasswordGeneratorTest {
    @Test
    void generatesTwentyCharacterPasswordsFromTheSupportedAlphabet() {
        String password = TemporaryPasswordGenerator.generate();

        assertEquals(20, password.length());
        assertTrue(password.matches("[ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%_-]{20}"));
    }
}
