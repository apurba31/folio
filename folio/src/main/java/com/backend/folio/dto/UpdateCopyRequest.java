package com.backend.folio.dto;

import com.backend.folio.model.enums.CopyStatus;

/**
 * Partial update for a library copy (null fields are left unchanged).
 */
public record UpdateCopyRequest(CopyStatus status, String barcode) {}
