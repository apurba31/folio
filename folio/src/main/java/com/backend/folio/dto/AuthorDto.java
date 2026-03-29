package com.backend.folio.dto;

import java.util.UUID;

/**
 * Public author projection for catalog responses.
 */
public record AuthorDto(UUID id, String firstName, String lastName, String bio, Integer birthYear) {
}
