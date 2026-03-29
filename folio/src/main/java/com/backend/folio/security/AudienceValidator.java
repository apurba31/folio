package com.backend.folio.security;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;

/**
 * Validates that a JWT audience includes Folio's configured Google client id.
 */
public class AudienceValidator implements OAuth2TokenValidator<Jwt> {

    private static final Logger log = LoggerFactory.getLogger(AudienceValidator.class);
    private static final OAuth2Error INVALID_AUDIENCE = new OAuth2Error(
            "invalid_token",
            "Token audience does not match expected client ID",
            null
    );

    private final String expectedClientId;

    /**
     * Creates an audience validator for the expected client id.
     *
     * @param expectedClientId expected Google OAuth2 client id
     */
    public AudienceValidator(String expectedClientId) {
        this.expectedClientId = expectedClientId;
    }

    /**
     * Validates the incoming JWT audience claim.
     *
     * @param jwt decoded JWT
     * @return success if expected audience is present, otherwise failure
     */
    @Override
    public OAuth2TokenValidatorResult validate(Jwt jwt) {
        if (jwt.getAudience() != null && jwt.getAudience().contains(expectedClientId)) {
            return OAuth2TokenValidatorResult.success();
        }
        log.warn("Audience mismatch");
        return OAuth2TokenValidatorResult.failure(INVALID_AUDIENCE);
    }
}
