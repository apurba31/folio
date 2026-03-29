package com.backend.folio.dto;

import java.time.Instant;
import java.util.UUID;

/**
 * Overdue loan row for staff: member display name and projected fine.
 */
public record OverdueLoanDto(
        UUID loanId,
        String bookTitle,
        String memberDisplayName,
        Instant dueDate,
        long daysOverdue,
        int fineCents) {}
