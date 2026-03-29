package com.backend.folio.security;

import com.backend.folio.config.FolioProperties;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/**
 * Security configuration for the Folio API.
 */
@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private final FolioProperties folioProperties;
    private final FolioAuthenticationEntryPoint authenticationEntryPoint;
    private final FolioAccessDeniedHandler accessDeniedHandler;

    /**
     * Creates a new security configuration.
     *
     * @param folioProperties typed Folio properties
     * @param authenticationEntryPoint RFC 7807 response writer for 401 responses
     * @param accessDeniedHandler RFC 7807 response writer for 403 responses
     */
    public SecurityConfig(
            FolioProperties folioProperties,
            FolioAuthenticationEntryPoint authenticationEntryPoint,
            FolioAccessDeniedHandler accessDeniedHandler
    ) {
        this.folioProperties = folioProperties;
        this.authenticationEntryPoint = authenticationEntryPoint;
        this.accessDeniedHandler = accessDeniedHandler;
    }

    /**
     * Configures Spring Security authorization rules and resource-server behavior.
     *
     * @param http HTTP security DSL
     * @param googleJwtAuthConverter converter that maps JWT to DB-backed authorities
     * @return configured security filter chain
     * @throws Exception when configuration fails
     */
    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            GoogleJwtAuthConverter googleJwtAuthConverter
    ) throws Exception {
        http
            // CSRF protects cookie/session flows. This API is bearer-token only and stateless.
            .csrf(csrf -> csrf.disable())
            .sessionManagement(session ->
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .exceptionHandling(ex -> ex
                    .authenticationEntryPoint(authenticationEntryPoint)
                    .accessDeniedHandler(accessDeniedHandler))
            .authorizeHttpRequests(auth -> auth
                // Public read-only catalog endpoints.
                .requestMatchers(HttpMethod.GET, "/api/books/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/genres/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/authors/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/books/*/reviews").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/reading-lists/public").permitAll()
                .requestMatchers("/actuator/health").permitAll()
                .requestMatchers("/v3/api-docs/**").permitAll()
                .requestMatchers("/swagger-ui/**").permitAll()

                // Member+ operations require authentication. Role comes from member_profiles, not JWT.
                .requestMatchers(HttpMethod.POST, "/api/books/*/reviews").authenticated()
                .requestMatchers(HttpMethod.PUT, "/api/reviews/**").authenticated()
                .requestMatchers(HttpMethod.DELETE, "/api/reviews/**").authenticated()
                .requestMatchers(HttpMethod.POST, "/api/holds/**").authenticated()
                .requestMatchers(HttpMethod.DELETE, "/api/holds/**").authenticated()
                .requestMatchers(HttpMethod.GET, "/api/holds/my").authenticated()
                .requestMatchers(HttpMethod.GET, "/api/loans/my").authenticated()
                .requestMatchers(HttpMethod.POST, "/api/loans/checkout").authenticated()
                .requestMatchers(HttpMethod.PUT, "/api/loans/*/return").authenticated()
                .requestMatchers(HttpMethod.POST, "/api/reading-lists/**").authenticated()
                .requestMatchers(HttpMethod.PUT, "/api/reading-lists/**").authenticated()
                .requestMatchers(HttpMethod.DELETE, "/api/reading-lists/**").authenticated()
                .requestMatchers(HttpMethod.GET, "/api/reading-lists/my").authenticated()
                .requestMatchers(HttpMethod.GET, "/api/users/me").authenticated()
                .requestMatchers(HttpMethod.PUT, "/api/users/me").authenticated()

                // Librarian+ can operate circulation/reporting endpoints.
                .requestMatchers(HttpMethod.GET, "/api/loans/overdue").hasAnyAuthority("ROLE_LIBRARIAN", "ROLE_ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/reviews/*/flag").hasAnyAuthority("ROLE_LIBRARIAN", "ROLE_ADMIN")
                .requestMatchers(HttpMethod.POST, "/api/copies/**").hasAnyAuthority("ROLE_LIBRARIAN", "ROLE_ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/copies/**").hasAnyAuthority("ROLE_LIBRARIAN", "ROLE_ADMIN")
                .requestMatchers(HttpMethod.GET, "/api/reports/**").hasAnyAuthority("ROLE_LIBRARIAN", "ROLE_ADMIN")

                // Admin-only management endpoints.
                .requestMatchers("/api/admin/**").hasAuthority("ROLE_ADMIN")
                .requestMatchers(HttpMethod.POST, "/api/books/*/cover")
                    .hasAnyAuthority("ROLE_LIBRARIAN", "ROLE_ADMIN")
                .requestMatchers(HttpMethod.POST, "/api/books").hasAnyAuthority("ROLE_LIBRARIAN", "ROLE_ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/books/**").hasAnyAuthority("ROLE_LIBRARIAN", "ROLE_ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/books/**").hasAuthority("ROLE_ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/copies/**").hasAuthority("ROLE_ADMIN")

                // Catch-all for any remaining API requests: authenticated users are allowed.
                .requestMatchers("/api/**").authenticated()

                // Deny anything not matched explicitly to avoid accidental public exposure.
                .anyRequest().denyAll()
            )
            .oauth2ResourceServer(oauth2 -> oauth2
                .jwt(jwt -> jwt.jwtAuthenticationConverter(googleJwtAuthConverter))
            );

        return http.build();
    }

    /**
     * Builds the CORS configuration source from application properties.
     *
     * @return CORS configuration source
     */
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        final CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(folioProperties.cors().allowedOrigins());
        // Vite may bind 5174+ when 5173 is busy; wildcard avoids CORS failures during local dev.
        config.setAllowedOriginPatterns(List.of("http://localhost:*", "http://127.0.0.1:*"));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Requested-With"));
        config.setExposedHeaders(List.of("Location"));
        config.setMaxAge(3600L);
        // JWTs are sent in Authorization header, so cookies/credentials are intentionally disabled.
        config.setAllowCredentials(false);

        final UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
