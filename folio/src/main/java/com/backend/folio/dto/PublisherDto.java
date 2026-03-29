package com.backend.folio.dto;

import java.util.UUID;

/**
 * Publisher projection for book detail responses.
 */
public record PublisherDto(UUID id, String name, String country) {
}
