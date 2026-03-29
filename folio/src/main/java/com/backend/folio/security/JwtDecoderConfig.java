package com.backend.folio.security;

import com.backend.folio.config.FolioProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtIssuerValidator;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;

/**
 * Configures JWT validation for Google-issued ID tokens.
 */
@Configuration
public class JwtDecoderConfig {

    /**
     * Builds a decoder that validates signature, timestamp, issuer, and audience.
     *
     * @param props Folio typed properties
     * @return configured JWT decoder
     */
    @Bean
    public JwtDecoder jwtDecoder(FolioProperties props) {
        final NimbusJwtDecoder decoder = NimbusJwtDecoder
                .withJwkSetUri("https://www.googleapis.com/oauth2/v3/certs")
                .build();

        // Audience validation is critical because Google uses the same issuer for all projects.
        // Without validating "aud" against our GOOGLE_CLIENT_ID, this API would accept tokens
        // minted for a different application, which is a severe authentication vulnerability.
        final OAuth2TokenValidator<Jwt> validators = new DelegatingOAuth2TokenValidator<>(
                new JwtTimestampValidator(),
                new JwtIssuerValidator("https://accounts.google.com"),
                new AudienceValidator(props.google().clientId())
        );

        decoder.setJwtValidator(validators);
        return decoder;
    }
}
