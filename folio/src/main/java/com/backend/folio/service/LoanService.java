package com.backend.folio.service;

import com.backend.folio.config.FolioProperties;
import com.backend.folio.dto.LoanBookRef;
import com.backend.folio.dto.LoanRecordDto;
import com.backend.folio.dto.PageDto;
import com.backend.folio.exception.ConflictException;
import com.backend.folio.exception.ForbiddenOperationException;
import com.backend.folio.exception.ResourceNotFoundException;
import com.backend.folio.model.Book;
import com.backend.folio.model.LibraryCopy;
import com.backend.folio.model.LoanRecord;
import com.backend.folio.model.enums.CopyStatus;
import com.backend.folio.model.enums.LoanStatus;
import com.backend.folio.repository.BookRepository;
import com.backend.folio.repository.LibraryCopyRepository;
import com.backend.folio.repository.LoanRepository;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Manages book loan lifecycle: checkout, return, fines, and loan listings.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class LoanService {

    private final LoanRepository loanRepository;
    private final LibraryCopyRepository copyRepository;
    private final BookRepository bookRepository;
    private final HoldService holdService;
    private final MinioService minioService;
    private final FolioProperties props;

    /**
     * Checks out the first available copy of a book for a member.
     *
     * @param bookId book to borrow
     * @param googleSub member subject from the validated ID token
     * @return created loan as API DTO
     */
    @Transactional
    public LoanRecordDto checkoutBook(UUID bookId, String googleSub) {
        log.debug("checkoutBook: bookId={}", bookId);

        bookRepository
                .findById(bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Book", bookId));

        if (loanRepository.existsActiveLoanByUserForBook(bookId, googleSub)) {
            throw new ConflictException("You already have this book on loan.");
        }

        final LibraryCopy copy = copyRepository
                .findFirstByBookIdAndStatus(bookId, CopyStatus.AVAILABLE)
                .orElseThrow(
                        () -> new ConflictException("No copies available. Place a hold instead."));

        copy.setStatus(CopyStatus.ON_LOAN);
        copyRepository.save(copy);

        final Instant now = Instant.now();
        final LoanRecord loan = LoanRecord.builder()
                .copy(copy)
                .googleSub(googleSub)
                .loanedAt(now)
                .dueAt(now.plus(props.loan().durationDays(), ChronoUnit.DAYS))
                .overdueFine(0)
                .status(LoanStatus.ACTIVE)
                .build();

        final LoanRecord saved = loanRepository.save(loan);
        log.info("Checkout complete: loanId={} bookId={}", saved.getId(), bookId);
        return toDto(saved);
    }

    /**
     * Marks a loan returned, applies overdue fines, and frees the copy for the next patron.
     *
     * @param loanId loan to close
     * @param callerGoogleSub authenticated subject
     * @param callerIsLibrarian when true, staff may return loans for other users
     * @return updated loan DTO
     */
    @Transactional
    public LoanRecordDto returnBook(UUID loanId, String callerGoogleSub, boolean callerIsLibrarian) {
        log.debug("returnBook: loanId={}", loanId);

        final LoanRecord loan = loanRepository
                .findById(loanId)
                .orElseThrow(() -> new ResourceNotFoundException("Loan", loanId));

        if (!loan.getGoogleSub().equals(callerGoogleSub) && !callerIsLibrarian) {
            throw new ForbiddenOperationException("You can only return your own loans.");
        }

        if (loan.getReturnedAt() != null || loan.getStatus() == LoanStatus.RETURNED) {
            throw new ConflictException("This loan has already been returned.");
        }

        final Instant now = Instant.now();
        loan.setReturnedAt(now);
        loan.setStatus(LoanStatus.RETURNED);

        if (now.isAfter(loan.getDueAt())) {
            final long daysOverdue = ChronoUnit.DAYS.between(loan.getDueAt(), now);
            final int fine = (int) (daysOverdue * props.loan().fineCentsPerDay());
            loan.setOverdueFine(fine);
            log.debug("Overdue fine calculated: daysOverdue={} fine={}cents", daysOverdue, fine);
        } else {
            loan.setOverdueFine(0);
        }

        final LibraryCopy copy = loan.getCopy();
        copy.setStatus(CopyStatus.AVAILABLE);
        copyRepository.save(copy);

        holdService.fulfillNextHold(copy.getBook().getId());

        final LoanRecord saved = loanRepository.save(loan);
        log.info("Return complete: loanId={}", loanId);
        return toDto(saved);
    }

    /**
     * Lists active loans for the signed-in member, earliest due first.
     *
     * @param googleSub member subject
     * @param pageable paging and sort (default keeps soonest due dates first)
     * @return page of active loans
     */
    @Transactional(readOnly = true)
    public PageDto<LoanRecordDto> getMyLoans(String googleSub, Pageable pageable) {
        log.debug("getMyLoans: page={} size={}", pageable.getPageNumber(), pageable.getPageSize());
        final Page<LoanRecord> page = loanRepository.findActiveLoansForUser(googleSub, pageable);
        return PageDto.from(page.map(this::toDto));
    }

    /**
     * Paginated overdue loans for staff dashboards.
     *
     * @param pageable paging
     * @return overdue slice
     */
    @Transactional(readOnly = true)
    public PageDto<LoanRecordDto> getOverdueLoans(Pageable pageable) {
        final Page<LoanRecord> page = loanRepository.findOverdueLoans(Instant.now(), pageable);
        return PageDto.from(page.map(this::toDto));
    }

    private LoanRecordDto toDto(LoanRecord loan) {
        final Instant now = Instant.now();
        final long daysRemaining = ChronoUnit.DAYS.between(now, loan.getDueAt());
        final boolean overdue = loan.getReturnedAt() == null && now.isAfter(loan.getDueAt());
        final String urgency = overdue ? "OVERDUE" : daysRemaining <= 3 ? "SOON" : "OK";

        final Book book = loan.getCopy().getBook();
        final String coverUrl = minioService.generatePresignedUrl(
                book.getCoverObjectKey(),
                Duration.ofMinutes(props.minio().presignedUrlTtlMinutes()));

        return new LoanRecordDto(
                loan.getId(),
                new LoanBookRef(book.getId(), book.getTitle(), coverUrl),
                loan.getCopy().getId(),
                loan.getLoanedAt(),
                loan.getDueAt(),
                loan.getReturnedAt(),
                loan.getOverdueFine(),
                daysRemaining,
                overdue,
                urgency);
    }
}
