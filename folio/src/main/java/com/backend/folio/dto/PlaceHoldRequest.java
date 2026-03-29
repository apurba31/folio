package com.backend.folio.dto;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

/**
 * Body for placing a hold on a book.
 *
 * @param bookId target book
 */
public record PlaceHoldRequest(
        @NotNull(message = "bookId is required") UUID bookId) {
}
