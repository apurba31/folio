package com.backend.folio.dto;

/**
 * Daily loan volume for charting (admin dashboard).
 */
public record DayStatDto(String date, long count) {}
