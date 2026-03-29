package com.backend.folio.security;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import org.springframework.security.test.context.support.WithSecurityContext;

/**
 * Test annotation that populates SecurityContext with a simulated Google-authenticated user.
 *
 * <p>Usage: annotate a test method or class to inject a {@code JwtAuthenticationToken}
 * with the specified claims. No real Google API calls are made.</p>
 */
@Target({ElementType.METHOD, ElementType.TYPE})
@Retention(RetentionPolicy.RUNTIME)
@WithSecurityContext(factory = WithMockGoogleUserFactory.class)
public @interface WithMockGoogleUser {

    String googleSub() default "test-google-sub-001";

    String email() default "test@example.com";

    String displayName() default "Test User";

    String role() default "ROLE_MEMBER";
}
