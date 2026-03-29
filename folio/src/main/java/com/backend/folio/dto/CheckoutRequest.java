package com.backend.folio.dto;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

/**
 * Payload for member checkout of the next available copy.
 *
 * @param bookId target catalog book
 */
public record CheckoutRequest(@NotNull(message = "bookId is required") UUID bookId) {
}
