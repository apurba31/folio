package com.backend.folio.dto;

import jakarta.validation.constraints.Size;

/**
 * Partial update for display name and bio only.
 */
public record UpdateProfileRequest(
        @Size(max = 255) String displayName,
        @Size(max = 1000) String bio
) {}
