package com.backend.folio.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Payload to create or replace review text and rating.
 *
 * @param rating star rating 1–5
 * @param body optional review body (stored as empty string when omitted)
 */
public record CreateReviewRequest(
        @NotNull @Min(1) @Max(5) Integer rating, @Size(max = 5000) String body) {}
