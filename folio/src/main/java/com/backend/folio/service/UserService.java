package com.backend.folio.service;

import com.backend.folio.dto.MemberProfileDto;
import com.backend.folio.dto.UpdateProfileRequest;
import com.backend.folio.exception.ResourceNotFoundException;
import com.backend.folio.model.MemberProfile;
import com.backend.folio.repository.MemberProfileRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Current user profile reads and limited self-service updates.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class UserService {

    private final MemberProfileRepository profileRepository;

    @Transactional(readOnly = true)
    @Cacheable(value = "member-profiles", key = "#googleSub")
    public MemberProfileDto getProfile(String googleSub) {
        log.debug("getProfile called");
        final MemberProfile profile = profileRepository
                .findById(googleSub)
                .orElseThrow(
                        () ->
                                new ResourceNotFoundException(
                                        "Profile not found. This should not happen if UserSyncService ran."));
        return toDto(profile);
    }

    @Transactional
    @CacheEvict(value = "member-profiles", key = "#googleSub")
    public MemberProfileDto updateProfile(String googleSub, UpdateProfileRequest req) {
        log.debug("updateProfile called");
        final MemberProfile profile = profileRepository
                .findById(googleSub)
                .orElseThrow(() -> new ResourceNotFoundException("MemberProfile", googleSub));

        if (req.displayName() != null && !req.displayName().isBlank()) {
            profile.setDisplayName(req.displayName().trim());
        }
        if (req.bio() != null) {
            profile.setBio(req.bio().trim());
        }

        return toDto(profileRepository.save(profile));
    }

    private MemberProfileDto toDto(MemberProfile p) {
        return new MemberProfileDto(
                p.getGoogleSub(),
                p.getEmail(),
                p.getDisplayName(),
                p.getAvatarUrl(),
                p.getRole().name(),
                p.getMembershipTier().name(),
                p.getBio(),
                p.getJoinDate(),
                p.getLastSeenAt(),
                p.isActive());
    }
}
