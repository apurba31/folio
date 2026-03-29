package com.backend.folio;

import com.backend.folio.config.FolioProperties;
import com.backend.folio.dto.LoanRecordDto;
import com.backend.folio.exception.ConflictException;
import com.backend.folio.exception.ForbiddenOperationException;
import com.backend.folio.model.Book;
import com.backend.folio.model.LibraryCopy;
import com.backend.folio.model.LoanRecord;
import com.backend.folio.model.enums.CopyStatus;
import com.backend.folio.model.enums.LoanStatus;
import com.backend.folio.repository.BookRepository;
import com.backend.folio.repository.LibraryCopyRepository;
import com.backend.folio.repository.LoanRepository;
import com.backend.folio.service.HoldService;
import com.backend.folio.service.LoanService;
import com.backend.folio.service.MinioService;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;

/**
 * Unit tests for {@link LoanService}.
 */
@ExtendWith(MockitoExtension.class)
class LoanServiceTest {

    @InjectMocks
    private LoanService loanService;

    @Mock
    private LoanRepository loanRepository;

    @Mock
    private LibraryCopyRepository copyRepository;

    @Mock
    private BookRepository bookRepository;

    @Mock
    private HoldService holdService;

    @Mock
    private MinioService minioService;

    @Mock
    private FolioProperties properties;

    private static final UUID BOOK_ID = UUID.fromString("d0000000-0000-0000-0000-000000000001");
    private static final UUID COPY_ID = UUID.fromString("e0000000-0000-0000-0000-000000000001");
    private static final UUID LOAN_ID = UUID.fromString("f0000000-0000-0000-0000-000000000001");
    private static final String MEMBER_SUB = "test-google-sub-001";
    private static final String OTHER_MEMBER_SUB = "test-google-sub-002";

    // =========================================================================
    // Checkout
    // =========================================================================
    @Nested
    @DisplayName("checkoutBook")
    class Checkout {

        @Test
        @DisplayName("creates loan and marks copy unavailable when copy is available")
        void checkoutBook_whenCopyAvailable_createsLoanAndMarksUnavailable() {
            final Book book = Book.builder().title("1984").isbn13("9780451524935").build();
            book.setId(BOOK_ID);

            final LibraryCopy copy = LibraryCopy.builder()
                    .book(book)
                    .barcode("FOLIO-001")
                    .status(CopyStatus.AVAILABLE)
                    .build();
            copy.setId(COPY_ID);

            given(bookRepository.findById(BOOK_ID)).willReturn(Optional.of(book));
            given(copyRepository.findFirstByBookIdAndStatus(BOOK_ID, CopyStatus.AVAILABLE))
                    .willReturn(Optional.of(copy));
            given(loanRepository.existsActiveLoanByUserForBook(BOOK_ID, MEMBER_SUB)).willReturn(false);
            given(properties.loan()).willReturn(new FolioProperties.Loan(14, 25));
            given(properties.minio()).willReturn(
                    new FolioProperties.Minio("http://minio", "k", "s", "b", 30));
            given(loanRepository.save(any(LoanRecord.class))).willAnswer(inv -> {
                final LoanRecord l = inv.getArgument(0);
                l.setId(LOAN_ID);
                return l;
            });
            given(minioService.generatePresignedUrl(any(), any())).willReturn(null);

            final LoanRecordDto dto = loanService.checkoutBook(BOOK_ID, MEMBER_SUB);

            assertThat(dto.id()).isEqualTo(LOAN_ID);
            assertThat(dto.copyId()).isEqualTo(COPY_ID);
            assertThat(copy.getStatus()).isEqualTo(CopyStatus.ON_LOAN);
            verify(copyRepository).save(copy);
        }

        @Test
        @DisplayName("throws ConflictException when no copy is available")
        void checkoutBook_whenNoCopyAvailable_throwsConflictException() {
            final Book book = Book.builder().title("1984").isbn13("9780451524935").build();
            book.setId(BOOK_ID);

            given(bookRepository.findById(BOOK_ID)).willReturn(Optional.of(book));
            given(copyRepository.findFirstByBookIdAndStatus(BOOK_ID, CopyStatus.AVAILABLE))
                    .willReturn(Optional.empty());
            given(loanRepository.existsActiveLoanByUserForBook(BOOK_ID, MEMBER_SUB)).willReturn(false);

            assertThatThrownBy(() -> loanService.checkoutBook(BOOK_ID, MEMBER_SUB))
                    .isInstanceOf(ConflictException.class)
                    .hasMessageContaining("available");
        }

        @Test
        @DisplayName("throws ConflictException when user already has active loan for this book")
        void checkoutBook_whenAlreadyBorrowedByUser_throwsConflictException() {
            final Book book = Book.builder().title("1984").isbn13("9780451524935").build();
            book.setId(BOOK_ID);

            given(bookRepository.findById(BOOK_ID)).willReturn(Optional.of(book));
            given(loanRepository.existsActiveLoanByUserForBook(BOOK_ID, MEMBER_SUB)).willReturn(true);

            assertThatThrownBy(() -> loanService.checkoutBook(BOOK_ID, MEMBER_SUB))
                    .isInstanceOf(ConflictException.class)
                    .hasMessageContaining("already");
        }
    }

    // =========================================================================
    // Return
    // =========================================================================
    @Nested
    @DisplayName("returnBook")
    class ReturnBook {

        @Test
        @DisplayName("sets returnedAt with zero fine when not overdue")
        void returnBook_whenNotOverdue_setsReturnedAtWithZeroFine() {
            final LoanRecord loan = buildActiveLoan(Instant.now().plus(7, ChronoUnit.DAYS));
            given(loanRepository.findById(LOAN_ID)).willReturn(Optional.of(loan));
            given(properties.minio()).willReturn(
                    new FolioProperties.Minio("http://minio", "k", "s", "b", 30));
            given(loanRepository.save(any(LoanRecord.class))).willAnswer(inv -> inv.getArgument(0));
            given(minioService.generatePresignedUrl(any(), any(Duration.class))).willReturn(null);

            final LoanRecordDto returned = loanService.returnBook(LOAN_ID, MEMBER_SUB, false);

            assertThat(returned.returnedAt()).isNotNull();
            assertThat(returned.overdueFine()).isZero();
        }

        @Test
        @DisplayName("calculates fine of 75 cents when overdue by 3 days")
        void returnBook_whenOverdueBy3Days_calculatesFine75Cents() {
            final LoanRecord loan = buildActiveLoan(Instant.now().minus(3, ChronoUnit.DAYS));
            given(loanRepository.findById(LOAN_ID)).willReturn(Optional.of(loan));
            given(properties.loan()).willReturn(new FolioProperties.Loan(14, 25));
            given(properties.minio()).willReturn(
                    new FolioProperties.Minio("http://minio", "k", "s", "b", 30));
            given(loanRepository.save(any(LoanRecord.class))).willAnswer(inv -> inv.getArgument(0));
            given(minioService.generatePresignedUrl(any(), any(Duration.class))).willReturn(null);

            final LoanRecordDto returned = loanService.returnBook(LOAN_ID, MEMBER_SUB, false);

            assertThat(returned.overdueFine()).isEqualTo(75);
        }

        @Test
        @DisplayName("throws ForbiddenOperationException when caller is not the loan owner")
        void returnBook_whenCallerIsNotOwner_throwsForbiddenOperationException() {
            final LoanRecord loan = buildActiveLoan(Instant.now().plus(7, ChronoUnit.DAYS));
            given(loanRepository.findById(LOAN_ID)).willReturn(Optional.of(loan));

            assertThatThrownBy(() -> loanService.returnBook(LOAN_ID, OTHER_MEMBER_SUB, false))
                    .isInstanceOf(ForbiddenOperationException.class);
        }

        @Test
        @DisplayName("allows librarian to return another member's loan")
        void returnBook_whenCallerIsLibrarian_allowsReturnForOtherUser() {
            final LoanRecord loan = buildActiveLoan(Instant.now().plus(7, ChronoUnit.DAYS));
            given(loanRepository.findById(LOAN_ID)).willReturn(Optional.of(loan));
            given(properties.minio()).willReturn(
                    new FolioProperties.Minio("http://minio", "k", "s", "b", 30));
            given(loanRepository.save(any(LoanRecord.class))).willAnswer(inv -> inv.getArgument(0));
            given(minioService.generatePresignedUrl(any(), any(Duration.class))).willReturn(null);

            final LoanRecordDto returned = loanService.returnBook(LOAN_ID, OTHER_MEMBER_SUB, true);

            assertThat(returned.returnedAt()).isNotNull();
        }

        @Test
        @DisplayName("throws ConflictException when loan is already returned")
        void returnBook_whenAlreadyReturned_throwsConflictException() {
            final LoanRecord loan = buildActiveLoan(Instant.now().plus(7, ChronoUnit.DAYS));
            loan.setStatus(LoanStatus.RETURNED);
            loan.setReturnedAt(Instant.now());
            given(loanRepository.findById(LOAN_ID)).willReturn(Optional.of(loan));

            assertThatThrownBy(() -> loanService.returnBook(LOAN_ID, MEMBER_SUB, false))
                    .isInstanceOf(ConflictException.class)
                    .hasMessageContaining("returned");
        }

        @Test
        @DisplayName("calls fulfillNextHold when returning")
        void returnBook_whenHoldsExist_callsFulfillNextHold() {
            final LoanRecord loan = buildActiveLoan(Instant.now().plus(7, ChronoUnit.DAYS));
            given(loanRepository.findById(LOAN_ID)).willReturn(Optional.of(loan));
            given(properties.minio()).willReturn(
                    new FolioProperties.Minio("http://minio", "k", "s", "b", 30));
            given(loanRepository.save(any(LoanRecord.class))).willAnswer(inv -> inv.getArgument(0));
            given(minioService.generatePresignedUrl(any(), any(Duration.class))).willReturn(null);

            loanService.returnBook(LOAN_ID, MEMBER_SUB, false);

            verify(holdService).fulfillNextHold(loan.getCopy().getBook().getId());
        }
    }

    private LoanRecord buildActiveLoan(Instant dueAt) {
        final Book book = Book.builder().title("1984").isbn13("9780451524935").build();
        book.setId(BOOK_ID);

        final LibraryCopy copy = LibraryCopy.builder()
                .book(book)
                .barcode("FOLIO-001")
                .status(CopyStatus.ON_LOAN)
                .build();
        copy.setId(COPY_ID);

        final LoanRecord loan = LoanRecord.builder()
                .copy(copy)
                .googleSub(MEMBER_SUB)
                .loanedAt(Instant.now().minus(7, ChronoUnit.DAYS))
                .dueAt(dueAt)
                .overdueFine(0)
                .status(LoanStatus.ACTIVE)
                .build();
        loan.setId(LOAN_ID);
        return loan;
    }
}
