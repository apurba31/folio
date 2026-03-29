package com.backend.folio.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

/**
 * Payload for creating a catalog book.
 */
public record BookCreateRequest(
        @NotBlank(message = "Title is required")
        @Size(max = 500) String title,

        @Size(max = 500) String subtitle,

        @NotBlank(message = "ISBN is required")
        @Pattern(regexp = "\\d{13}", message = "ISBN must be exactly 13 digits")
        String isbn,

        String description,

        @Min(1000) @Max(2100) Integer publishedYear,

        @Min(1) Integer pageCount,

        @Size(min = 2, max = 10) String language,

        @NotNull(message = "At least one author required")
        List<UUID> authorIds,

        @NotEmpty(message = "At least one genre required")
        List<UUID> genreIds,

        UUID publisherId
) {
}
