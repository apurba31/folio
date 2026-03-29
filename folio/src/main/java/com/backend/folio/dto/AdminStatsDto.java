package com.backend.folio.dto;

import java.util.List;

/**
 * System-wide metrics for admin dashboards.
 */
public record AdminStatsDto(
        long totalBooks,
        long totalCopies,
        long activeLoans,
        long overdueLoans,
        long activeMembers,
        long totalReviews,
        long flaggedReviews,
        List<GenreStatDto> topGenres,
        List<DayStatDto> loansLast7Days) {}
