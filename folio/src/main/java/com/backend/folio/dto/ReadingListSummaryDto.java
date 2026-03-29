package com.backend.folio.dto;

import java.time.Instant;
import java.util.UUID;

/**
 * Reading list row for "my lists" and public gallery APIs.
 *
 * @param id list id
 * @param ownerGoogleSub owner subject
 * @param ownerDisplayName denormalized display name
 * @param name list title
 * @param description optional blurb
 * @param isPublic visible on /public feed
 * @param bookCount books in list
 * @param createdAt creation time
 */
public record ReadingListSummaryDto(
        UUID id,
        String ownerGoogleSub,
        String ownerDisplayName,
        String name,
        String description,
        boolean isPublic,
        int bookCount,
        Instant createdAt) {
}
