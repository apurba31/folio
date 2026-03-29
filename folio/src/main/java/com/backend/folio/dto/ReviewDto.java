package com.backend.folio.dto;

import java.time.Instant;
import java.util.UUID;

/**
 * Book review returned from the API.
 *
 * @param id review id
 * @param bookId book id
 * @param author reviewer display info
 * @param rating 1–5 stars
 * @param body review text
 * @param createdAt created timestamp
 * @param updatedAt updated timestamp
 * @param isFlagged true when staff flagged the review for moderation
 */
public record ReviewDto(
        UUID id,
        UUID bookId,
        ReviewAuthorRef author,
        int rating,
        String body,
        Instant createdAt,
        Instant updatedAt,
        boolean isFlagged) {}
