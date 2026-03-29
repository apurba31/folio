package com.backend.folio.dto;

import java.time.Instant;
import java.time.LocalDate;

/**
 * Current member profile returned after Google sign-in and on updates.
 */
public record MemberProfileDto(
        String googleSub,
        String email,
        String displayName,
        String avatarUrl,
        String role,
        String membershipTier,
        String bio,
        LocalDate joinDate,
        Instant lastSeenAt,
        boolean isActive
) {}
