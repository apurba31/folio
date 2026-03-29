package com.backend.folio.dto;

import java.time.Instant;
import java.util.UUID;

/**
 * API view of a loan, including circulation metadata and presentation fields.
 *
 * @param id loan id
 * @param book book summary for lists and cards
 * @param copyId checked-out copy id
 * @param loanedAt checkout instant
 * @param dueDate due instant (maps entity {@code dueAt})
 * @param returnedAt null while active
 * @param overdueFine accumulated late fee in cents
 * @param daysRemaining days until due; negative when overdue (only meaningful while active)
 * @param isOverdue true when not returned and past due
 * @param urgency coarse UX hint: OK, SOON (≤3 days), or OVERDUE
 */
public record LoanRecordDto(
        UUID id,
        LoanBookRef book,
        UUID copyId,
        Instant loanedAt,
        Instant dueDate,
        Instant returnedAt,
        int overdueFine,
        long daysRemaining,
        boolean isOverdue,
        String urgency
) {
}
