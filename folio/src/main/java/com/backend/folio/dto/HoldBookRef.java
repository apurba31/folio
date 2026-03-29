package com.backend.folio.dto;

import java.util.UUID;

/**
 * Minimal book projection embedded in hold responses.
 *
 * @param bookId catalog id
 * @param title display title
 * @param coverImageUrl presigned cover URL or null
 */
public record HoldBookRef(UUID bookId, String title, String coverImageUrl) {
}
