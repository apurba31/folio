package com.backend.folio.dto;

import com.backend.folio.model.enums.CopyStatus;
import java.util.UUID;

/**
 * Library copy as returned by admin APIs.
 */
public record LibraryCopyDto(UUID id, UUID bookId, String barcode, CopyStatus status) {}
