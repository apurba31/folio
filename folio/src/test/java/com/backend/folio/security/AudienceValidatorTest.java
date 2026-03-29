package com.backend.folio.security;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Unit tests for {@link AudienceValidator}.
 */
class AudienceValidatorTest {

    private static final String EXPECTED_CLIENT_ID = "test-client-id.apps.googleusercontent.com";
    private final AudienceValidator validator = new AudienceValidator(EXPECTED_CLIENT_ID);

    @Test
    @DisplayName("returns success when audience matches expected client ID")
    void validate_whenAudienceMatches_returnsSuccess() {
        final Jwt jwt = Jwt.withTokenValue("mock-token")
                .header("alg", "RS256")
                .claim("sub", "user-sub")
                .claim("aud", List.of(EXPECTED_CLIENT_ID))
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(3600))
                .build();

        final OAuth2TokenValidatorResult result = validator.validate(jwt);

        assertThat(result.hasErrors()).isFalse();
    }

    @Test
    @DisplayName("returns failure when audience does not match expected client ID")
    void validate_whenAudienceMismatch_returnsFailure() {
        final Jwt jwt = Jwt.withTokenValue("mock-token")
                .header("alg", "RS256")
                .claim("sub", "user-sub")
                .claim("aud", List.of("wrong-client-id.apps.googleusercontent.com"))
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(3600))
                .build();

        final OAuth2TokenValidatorResult result = validator.validate(jwt);

        assertThat(result.hasErrors()).isTrue();
        assertThat(result.getErrors()).hasSize(1);
        assertThat(result.getErrors().iterator().next().getDescription())
                .contains("audience");
    }

    @Test
    @DisplayName("returns failure when no audience claim is present")
    void validate_whenNoAudienceClaim_returnsFailure() {
        final Jwt jwt = Jwt.withTokenValue("mock-token")
                .header("alg", "RS256")
                .claim("sub", "user-sub")
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(3600))
                .build();

        final OAuth2TokenValidatorResult result = validator.validate(jwt);

        assertThat(result.hasErrors()).isTrue();
    }
}
