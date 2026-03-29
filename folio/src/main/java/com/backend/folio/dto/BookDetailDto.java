package com.backend.folio.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Full book detail including circulation aggregates and audit timestamps.
 */
public record BookDetailDto(
        UUID id,
        String isbn,
        String title,
        String subtitle,
        String description,
        Integer publishedYear,
        Integer pageCount,
        String language,
        List<AuthorDto> authors,
        List<GenreDto> genres,
        PublisherDto publisher,
        double avgRating,
        long reviewCount,
        int availableCopies,
        int totalCopies,
        String coverImageUrl,
        Instant createdAt,
        Instant updatedAt) {
}
