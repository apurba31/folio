package com.backend.folio.dto;

import java.util.UUID;

/**
 * Genre projection including URL slug for filtering.
 */
public record GenreDto(UUID id, String name, String slug) {
}
