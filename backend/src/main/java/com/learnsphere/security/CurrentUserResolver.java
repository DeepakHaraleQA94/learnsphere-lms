package com.learnsphere.security;

import com.learnsphere.model.User;
import com.learnsphere.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CurrentUserResolver {
    private final AuthTokenService tokens;
    private final UserService users;

    public CurrentUserResolver(AuthTokenService tokens, UserService users) {
        this.tokens = tokens;
        this.users = users;
    }

    public User requireUser(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "A signed bearer token is required.");
        }
        AuthTokenService.Identity identity = tokens.verify(authorization.substring(7))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "The session token is invalid or expired."));
        User user = users.getUserById(identity.userId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "The session account no longer exists."));
        if (!user.getEmail().equalsIgnoreCase(identity.email()) ||
                !user.getRole().equalsIgnoreCase(identity.role()) ||
                !user.getInstituteId().equalsIgnoreCase(identity.instituteId()) ||
                !"Active".equalsIgnoreCase(user.getStatus())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "The session no longer matches an active account.");
        }
        return user;
    }

    public String resolveTenant(User user, String requestedTenant) {
        String tenant = requestedTenant == null || requestedTenant.isBlank()
                ? user.getInstituteId()
                : requestedTenant.trim().toUpperCase();
        if (!"SUPER_ADMIN".equalsIgnoreCase(user.getRole()) &&
                !user.getInstituteId().equalsIgnoreCase(tenant)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot access another institute's community.");
        }
        return tenant;
    }
}
