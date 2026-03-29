package com.backend.folio.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

/**
 * Partial update payload for book metadata and relationships.
 */
public record BookUpdateRequest(
        @Size(max = 500) String title,
        @Size(max = 500) String subtitle,
        String description,
        @Min(1000) @Max(2100) Integer publishedYear,
        @Min(1) Integer pageCount,
        @Size(min = 2, max = 10) String language,
        List<UUID> authorIds,
        List<UUID> genreIds,
        UUID publisherId
) {
}
