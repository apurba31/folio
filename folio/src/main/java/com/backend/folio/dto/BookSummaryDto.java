package com.backend.folio.dto;

import java.util.List;
import java.util.UUID;

/**
 * Book card / list row with computed availability and rating aggregates.
 */
public record BookSummaryDto(
        UUID id,
        String title,
        String subtitle,
        List<AuthorDto> authors,
        List<GenreDto> genres,
        double avgRating,
        long reviewCount,
        int availableCopies,
        String coverImageUrl,
        Integer publishedYear,
        String language) {
}
