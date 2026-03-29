package com.backend.folio.dto;

/**
 * Aggregated loan count for a genre (admin dashboard).
 */
public record GenreStatDto(String genreName, String genreSlug, long loanCount) {}
