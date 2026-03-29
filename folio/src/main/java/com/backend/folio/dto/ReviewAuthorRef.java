package com.backend.folio.dto;

/**
 * Public author snippet embedded in a book review.
 *
 * @param displayName reviewer display name
 * @param avatarUrl optional avatar URL
 */
public record ReviewAuthorRef(String displayName, String avatarUrl) {}
