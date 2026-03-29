package com.backend.folio.model;

import com.backend.folio.model.enums.LoanStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Loan transaction record.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "loan_records")
public class LoanRecord extends AuditableEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "copy_id", nullable = false)
    private LibraryCopy copy;

    // Store googleSub directly to avoid loading full member profile on loan queries.
    @Column(name = "google_sub", nullable = false)
    private String googleSub;

    @Column(nullable = false)
    private Instant loanedAt;

    @Column(nullable = false)
    private Instant dueAt;

    private Instant returnedAt;

    /**
     * Late fee in whole cents, set when the book is returned after {@link #dueAt}.
     */
    @Column(name = "overdue_fine", nullable = false)
    private int overdueFine;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private LoanStatus status;
}
