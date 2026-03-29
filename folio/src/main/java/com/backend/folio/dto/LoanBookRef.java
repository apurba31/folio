package com.backend.folio.dto;

import java.util.UUID;

/**
 * Minimal book reference embedded in loan responses.
 *
 * @param bookId catalog id
 * @param title display title
 * @param coverImageUrl presigned cover URL or null when no object key
 */
public record LoanBookRef(UUID bookId, String title, String coverImageUrl) {
}
