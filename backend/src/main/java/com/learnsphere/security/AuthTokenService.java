package com.learnsphere.security;

import com.learnsphere.model.User;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;

@Service
public class AuthTokenService {
    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private static final Duration TOKEN_LIFETIME = Duration.ofHours(8);

    @Value("${app.security.jwt-secret:}")
    private String secret;

    public String issue(User user) {
        requireConfigured();
        long expiresAt = Instant.now().plus(TOKEN_LIFETIME).getEpochSecond();
        String payload = String.join("\n",
                user.getId(),
                user.getEmail().toLowerCase(),
                user.getRole().toUpperCase(),
                user.getInstituteId(),
                Long.toString(expiresAt));
        String encodedPayload = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        return "ls1." + encodedPayload + "." + encode(sign(encodedPayload));
    }

    public Optional<Identity> verify(String token) {
        if (secret == null || secret.length() < 32 || token == null || token.length() > 4096) {
            return Optional.empty();
        }
        String[] parts = token.split("\\.", -1);
        if (parts.length != 3 || !"ls1".equals(parts[0])) return Optional.empty();

        try {
            byte[] expected = sign(parts[1]);
            byte[] actual = Base64.getUrlDecoder().decode(parts[2]);
            if (!MessageDigest.isEqual(expected, actual)) return Optional.empty();

            String[] values = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8)
                    .split("\n", -1);
            if (values.length != 5) return Optional.empty();
            long expiresAt = Long.parseLong(values[4]);
            if (expiresAt <= Instant.now().getEpochSecond()) return Optional.empty();
            return Optional.of(new Identity(values[0], values[1], values[2], values[3], expiresAt));
        } catch (IllegalArgumentException ex) {
            return Optional.empty();
        }
    }

    public void requireConfigured() {
        if (secret == null || secret.length() < 32) {
            throw new IllegalStateException("Set JWT_SECRET to a random secret of at least 32 characters.");
        }
    }

    private byte[] sign(String payload) {
        requireConfigured();
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), HMAC_ALGORITHM));
            return mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
        } catch (Exception ex) {
            throw new IllegalStateException("Could not sign the authentication token.", ex);
        }
    }

    private String encode(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public record Identity(String userId, String email, String role, String instituteId, long expiresAt) {}
}
