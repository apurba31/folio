package com.backend.folio.security;

import com.backend.folio.model.MemberProfile;
import com.backend.folio.service.UserSyncService;
import java.util.Set;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

/**
 * Converts a verified Google JWT into a Spring authentication object.
 */
@Component
public class GoogleJwtAuthConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    private final UserSyncService userSyncService;

    /**
     * Creates a converter with the user synchronization service.
     *
     * @param userSyncService user synchronization service
     */
    public GoogleJwtAuthConverter(UserSyncService userSyncService) {
        this.userSyncService = userSyncService;
    }

    /**
     * Creates an authenticated token whose authorities come from member_profiles.role.
     *
     * @param jwt validated JWT
     * @return authentication token for Spring SecurityContext
     */
    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        final String googleSub = jwt.getSubject();
        final String email = jwt.getClaimAsString("email");
        final String name = jwt.getClaimAsString("name");
        final String pictureUrl = jwt.getClaimAsString("picture");

        // REQUIRES_NEW in UserSyncService is required because authentication happens in
        // the security filter chain, outside request business transactions. A separate
        // transaction ensures first-login upsert is committed before authorities are read.
        final MemberProfile profile = userSyncService.syncUser(googleSub, email, name, pictureUrl);

        return new JwtAuthenticationToken(
                jwt,
                Set.of(new SimpleGrantedAuthority(profile.getRole().name())),
                googleSub
        );
    }
}
