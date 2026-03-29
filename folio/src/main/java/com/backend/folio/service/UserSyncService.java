package com.backend.folio.service;

import com.backend.folio.model.MemberProfile;
import com.backend.folio.model.enums.MemberRole;
import com.backend.folio.model.enums.MembershipTier;
import com.backend.folio.repository.MemberProfileRepository;
import java.time.Instant;
import java.time.LocalDate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Synchronizes Google users into member_profiles.
 */
@Service
public class UserSyncService {

    private static final Logger log = LoggerFactory.getLogger(UserSyncService.class);

    private final MemberProfileRepository memberProfileRepository;

    /**
     * Creates a new user sync service.
     *
     * @param memberProfileRepository member profile repository
     */
    public UserSyncService(MemberProfileRepository memberProfileRepository) {
        this.memberProfileRepository = memberProfileRepository;
    }

    /**
     * Upserts a member profile from Google claims.
     *
     * <p>REQUIRES_NEW is critical because this method is invoked during authentication in
     * the filter chain. It must commit independently so the first request can immediately
     * use the persisted role while building SecurityContext.</p>
     *
     * @param googleSub stable Google subject
     * @param email user email
     * @param displayName display name
     * @param avatarUrl avatar URL
     * @return persisted profile
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public MemberProfile syncUser(String googleSub, String email, String displayName, String avatarUrl) {
        return memberProfileRepository.findById(googleSub)
                .map(existing -> {
                    existing.setDisplayName(displayName);
                    existing.setAvatarUrl(avatarUrl);
                    existing.setLastSeenAt(Instant.now());
                    log.debug("Updated existing member profile from Google sign-in.");
                    return memberProfileRepository.save(existing);
                })
                .orElseGet(() -> {
                    final MemberProfile newProfile = MemberProfile.builder()
                            .googleSub(googleSub)
                            .email(email)
                            .displayName(displayName)
                            .avatarUrl(avatarUrl)
                            .role(MemberRole.ROLE_MEMBER)
                            .membershipTier(MembershipTier.BASIC)
                            .joinDate(LocalDate.now())
                            .isActive(true)
                            .lastSeenAt(Instant.now())
                            .build();
                    log.info("Created new member profile from first Google sign-in.");
                    return memberProfileRepository.save(newProfile);
                });
    }
}
