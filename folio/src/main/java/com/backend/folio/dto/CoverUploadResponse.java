package com.backend.folio.dto;

/**
 * Response after uploading a book cover to object storage.
 */
public record CoverUploadResponse(String coverImageUrl, String coverImageKey) {
}
