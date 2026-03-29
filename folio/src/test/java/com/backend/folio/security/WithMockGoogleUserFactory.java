package com.backend.folio.security;

import java.time.Instant;
import java.util.Map;
import java.util.Set;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.test.context.support.WithSecurityContextFactory;

/**
 * Factory that builds a {@code JwtAuthenticationToken} from {@link WithMockGoogleUser} claims.
 */
public class WithMockGoogleUserFactory implements WithSecurityContextFactory<WithMockGoogleUser> {

    @Override
    public SecurityContext createSecurityContext(WithMockGoogleUser annotation) {
        final Jwt jwt = new Jwt(
                "mock-token-value",
                Instant.now(),
                Instant.now().plusSeconds(3600),
                Map.of("alg", "RS256"),
                Map.of(
                        "sub", annotation.googleSub(),
                        "email", annotation.email(),
                        "name", annotation.displayName(),
                        "aud", "test-client-id.apps.googleusercontent.com",
                        "iss", "https://accounts.google.com"
                )
        );

        final JwtAuthenticationToken authentication = new JwtAuthenticationToken(
                jwt,
                Set.of(new SimpleGrantedAuthority(annotation.role())),
                annotation.googleSub()
        );

        final SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        return context;
    }
}
