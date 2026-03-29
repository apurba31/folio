package com.backend.folio.security;

import com.backend.folio.model.MemberProfile;
import com.backend.folio.model.enums.MemberRole;
import com.backend.folio.model.enums.MembershipTier;
import com.backend.folio.service.UserSyncService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;

/**
 * Unit tests for {@link GoogleJwtAuthConverter}.
 */
@ExtendWith(MockitoExtension.class)
class GoogleJwtAuthConverterTest {

    @InjectMocks
    private GoogleJwtAuthConverter converter;

    @Mock
    private UserSyncService userSyncService;

    private static final String GOOGLE_SUB = "google-sub-new-user";
    private static final String EMAIL = "newuser@gmail.com";
    private static final String NAME = "New User";
    private static final String PICTURE = "https://lh3.googleusercontent.com/photo.jpg";

    @Test
    @DisplayName("creates default MEMBER profile for a new Google user")
    void convert_withNewGoogleUser_createsDefaultMemberProfile() {
        final Jwt jwt = buildJwt(GOOGLE_SUB, EMAIL, NAME, PICTURE);
        final MemberProfile newProfile = buildProfile(GOOGLE_SUB, EMAIL, NAME, MemberRole.ROLE_MEMBER);

        given(userSyncService.syncUser(eq(GOOGLE_SUB), eq(EMAIL), eq(NAME), eq(PICTURE)))
                .willReturn(newProfile);

        final AbstractAuthenticationToken result = converter.convert(jwt);

        assertThat(result).isInstanceOf(JwtAuthenticationToken.class);
        assertThat(result.getName()).isEqualTo(GOOGLE_SUB);
        assertThat(result.getAuthorities())
                .containsExactly(new SimpleGrantedAuthority("ROLE_MEMBER"));
        verify(userSyncService).syncUser(GOOGLE_SUB, EMAIL, NAME, PICTURE);
    }

    @Test
    @DisplayName("updates lastSeenAt and profile for an existing user")
    void convert_withExistingUser_updatesLastSeenAtAndProfile() {
        final Jwt jwt = buildJwt(GOOGLE_SUB, EMAIL, "Updated Name", PICTURE);
        final MemberProfile existingProfile = buildProfile(GOOGLE_SUB, EMAIL, "Updated Name", MemberRole.ROLE_LIBRARIAN);

        given(userSyncService.syncUser(eq(GOOGLE_SUB), eq(EMAIL), eq("Updated Name"), eq(PICTURE)))
                .willReturn(existingProfile);

        final AbstractAuthenticationToken result = converter.convert(jwt);

        assertThat(result.getAuthorities())
                .containsExactly(new SimpleGrantedAuthority("ROLE_LIBRARIAN"));
    }

    @Test
    @DisplayName("returns ADMIN authority when user has admin role in DB")
    void convert_withAdminGoogleSub_returnsAdminAuthority() {
        final Jwt jwt = buildJwt("admin-sub", "admin@example.com", "Admin User", null);
        final MemberProfile adminProfile = buildProfile("admin-sub", "admin@example.com", "Admin User", MemberRole.ROLE_ADMIN);

        given(userSyncService.syncUser(eq("admin-sub"), eq("admin@example.com"), eq("Admin User"), eq(null)))
                .willReturn(adminProfile);

        final AbstractAuthenticationToken result = converter.convert(jwt);

        assertThat(result.getAuthorities())
                .containsExactly(new SimpleGrantedAuthority("ROLE_ADMIN"));
    }

    private Jwt buildJwt(String sub, String email, String name, String picture) {
        final Jwt.Builder builder = Jwt.withTokenValue("mock-token")
                .header("alg", "RS256")
                .claim("sub", sub)
                .claim("email", email)
                .claim("name", name)
                .claim("aud", "test-client-id.apps.googleusercontent.com")
                .claim("iss", "https://accounts.google.com")
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(3600));

        if (picture != null) {
            builder.claim("picture", picture);
        }

        return builder.build();
    }

    private MemberProfile buildProfile(String googleSub, String email, String name, MemberRole role) {
        return MemberProfile.builder()
                .googleSub(googleSub)
                .email(email)
                .displayName(name)
                .role(role)
                .membershipTier(MembershipTier.BASIC)
                .joinDate(LocalDate.now())
                .isActive(true)
                .lastSeenAt(Instant.now())
                .build();
    }
}
