package com.backend.folio.dto;

import com.backend.folio.model.enums.HoldStatus;
import java.time.Instant;
import java.util.UUID;

/**
 * API view of a hold including queue metadata.
 *
 * @param id hold id
 * @param book book reference with cover URL
 * @param status lifecycle status
 * @param queuePosition 1-based position in the active waitlist for this book
 * @param placedAt when the hold was placed ({@code createdAt} on the entity)
 * @param expiresAt when the hold expires if not fulfilled
 */
public record HoldDto(
        UUID id,
        HoldBookRef book,
        HoldStatus status,
        int queuePosition,
        Instant placedAt,
        Instant expiresAt) {
}
