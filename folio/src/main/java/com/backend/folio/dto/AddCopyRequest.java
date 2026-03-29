package com.backend.folio.dto;

import com.backend.folio.model.enums.CopyStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.UUID;

/**
 * Request to register a new physical copy (unique barcode per copy).
 */
public record AddCopyRequest(
        @NotNull UUID bookId,
        @NotBlank String barcode,
        CopyStatus status) {}
