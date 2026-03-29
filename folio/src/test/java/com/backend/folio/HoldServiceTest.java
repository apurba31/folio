package com.backend.folio;

import com.backend.folio.config.FolioProperties;
import com.backend.folio.dto.HoldDto;
import com.backend.folio.exception.ConflictException;
import com.backend.folio.exception.ForbiddenOperationException;
import com.backend.folio.mapper.HoldMapperImpl;
import com.backend.folio.model.Book;
import com.backend.folio.model.Hold;
import com.backend.folio.model.enums.HoldStatus;
import com.backend.folio.repository.BookRepository;
import com.backend.folio.repository.HoldRepository;
import com.backend.folio.repository.LibraryCopyRepository;
import com.backend.folio.service.HoldService;
import com.backend.folio.service.MinioService;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;

/**
 * Unit tests for {@link HoldService}.
 */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class HoldServiceTest {

    @Mock
    private HoldRepository holdRepository;

    @Mock
    private BookRepository bookRepository;

    @Mock
    private LibraryCopyRepository copyRepository;

    @Mock
    private FolioProperties properties;

    @Mock
    private MinioService minioService;

    private HoldService holdService;

    private static final UUID BOOK_ID = UUID.fromString("d0000000-0000-0000-0000-000000000001");
    private static final UUID HOLD_ID = UUID.fromString("a1000000-0000-0000-0000-000000000001");
    private static final String MEMBER_SUB = "test-google-sub-001";
    private static final String LIBRARIAN_SUB = "test-google-sub-librarian";
    private static final String OTHER_MEMBER_SUB = "test-google-sub-002";

    @BeforeEach
    void setUp() {
        holdService = new HoldService(
                holdRepository,
                copyRepository,
                bookRepository,
                minioService,
                properties,
                new HoldMapperImpl());
        given(minioService.generatePresignedUrl(any(), any())).willReturn("https://example.test/cover");
        given(properties.minio())
                .willReturn(new FolioProperties.Minio("http://localhost:9000", "k", "s", "folio", 30));
    }

    @Nested
    @DisplayName("placeHold")
    class PlaceHold {

        @Test
        @DisplayName("creates hold when no copies are available")
        void placeHold_whenNoCopiesAvailable_createsHold() {
            final Book book = Book.builder().title("1984").isbn13("9780451524935").build();
            book.setId(BOOK_ID);

            given(bookRepository.findById(BOOK_ID)).willReturn(Optional.of(book));
            given(copyRepository.countAvailableByBookId(BOOK_ID)).willReturn(0L);
            given(holdRepository.findByBookIdAndGoogleSubAndStatus(BOOK_ID, MEMBER_SUB, HoldStatus.ACTIVE))
                    .willReturn(Optional.empty());
            given(holdRepository.countActiveHoldsByUser(MEMBER_SUB)).willReturn(0L);
            given(holdRepository.countByBookIdAndStatus(BOOK_ID, HoldStatus.ACTIVE)).willReturn(0L);
            given(properties.hold()).willReturn(new FolioProperties.Hold(3, 3));
            given(holdRepository.save(any(Hold.class))).willAnswer(inv -> {
                final Hold h = inv.getArgument(0);
                h.setId(HOLD_ID);
                h.setCreatedAt(Instant.parse("2024-01-01T00:00:00Z"));
                return h;
            });

            final HoldDto dto = holdService.placeHold(BOOK_ID, MEMBER_SUB);

            assertThat(dto.status()).isEqualTo(HoldStatus.ACTIVE);
            assertThat(dto.book().bookId()).isEqualTo(BOOK_ID);
            assertThat(dto.queuePosition()).isEqualTo(1);
            verify(holdRepository).save(any(Hold.class));
        }

        @Test
        @DisplayName("throws ConflictException when copies are available")
        void placeHold_whenCopiesAvailable_throwsConflictException() {
            final Book book = Book.builder().title("1984").isbn13("9780451524935").build();
            book.setId(BOOK_ID);

            given(bookRepository.findById(BOOK_ID)).willReturn(Optional.of(book));
            given(copyRepository.countAvailableByBookId(BOOK_ID)).willReturn(2L);

            assertThatThrownBy(() -> holdService.placeHold(BOOK_ID, MEMBER_SUB))
                    .isInstanceOf(ConflictException.class)
                    .hasMessageContaining("available");
        }

        @Test
        @DisplayName("throws ConflictException when user already has active hold on this book")
        void placeHold_whenUserAlreadyHasActiveHold_throwsConflictException() {
            final Book book = Book.builder().title("1984").isbn13("9780451524935").build();
            book.setId(BOOK_ID);
            final Hold existing = Hold.builder()
                    .book(book)
                    .googleSub(MEMBER_SUB)
                    .status(HoldStatus.ACTIVE)
                    .expiresAt(Instant.now().plus(3, ChronoUnit.DAYS))
                    .build();

            given(bookRepository.findById(BOOK_ID)).willReturn(Optional.of(book));
            given(copyRepository.countAvailableByBookId(BOOK_ID)).willReturn(0L);
            given(holdRepository.findByBookIdAndGoogleSubAndStatus(BOOK_ID, MEMBER_SUB, HoldStatus.ACTIVE))
                    .willReturn(Optional.of(existing));

            assertThatThrownBy(() -> holdService.placeHold(BOOK_ID, MEMBER_SUB))
                    .isInstanceOf(ConflictException.class)
                    .hasMessageContaining("already");
        }

        @Test
        @DisplayName("throws ConflictException when user has 3 active holds")
        void placeHold_whenUserHas3ActiveHolds_throwsConflictException() {
            final Book book = Book.builder().title("1984").isbn13("9780451524935").build();
            book.setId(BOOK_ID);

            given(bookRepository.findById(BOOK_ID)).willReturn(Optional.of(book));
            given(copyRepository.countAvailableByBookId(BOOK_ID)).willReturn(0L);
            given(holdRepository.findByBookIdAndGoogleSubAndStatus(BOOK_ID, MEMBER_SUB, HoldStatus.ACTIVE))
                    .willReturn(Optional.empty());
            given(holdRepository.countActiveHoldsByUser(MEMBER_SUB)).willReturn(3L);
            given(properties.hold()).willReturn(new FolioProperties.Hold(3, 3));

            assertThatThrownBy(() -> holdService.placeHold(BOOK_ID, MEMBER_SUB))
                    .isInstanceOf(ConflictException.class)
                    .hasMessageContaining("Maximum");
        }
    }

    @Nested
    @DisplayName("cancelHold")
    class CancelHold {

        @Test
        @DisplayName("sets status to CANCELLED when caller is the hold owner")
        void cancelHold_whenCallerIsOwner_setsStatusCancelled() {
            final Hold hold = buildActiveHold(MEMBER_SUB);
            given(holdRepository.findById(HOLD_ID)).willReturn(Optional.of(hold));
            given(holdRepository.save(any(Hold.class))).willAnswer(inv -> inv.getArgument(0));

            holdService.cancelHold(HOLD_ID, MEMBER_SUB, false);

            assertThat(hold.getStatus()).isEqualTo(HoldStatus.CANCELLED);
            verify(holdRepository).save(hold);
        }

        @Test
        @DisplayName("succeeds when caller is a librarian (even if not owner)")
        void cancelHold_whenCallerIsLibrarian_succeeds() {
            final Hold hold = buildActiveHold(MEMBER_SUB);
            given(holdRepository.findById(HOLD_ID)).willReturn(Optional.of(hold));
            given(holdRepository.save(any(Hold.class))).willAnswer(inv -> inv.getArgument(0));

            holdService.cancelHold(HOLD_ID, LIBRARIAN_SUB, true);

            assertThat(hold.getStatus()).isEqualTo(HoldStatus.CANCELLED);
        }

        @Test
        @DisplayName("throws ForbiddenOperationException when caller is neither owner nor librarian")
        void cancelHold_whenCallerIsNeitherOwnerNorLibrarian_throwsForbidden() {
            final Hold hold = buildActiveHold(MEMBER_SUB);
            given(holdRepository.findById(HOLD_ID)).willReturn(Optional.of(hold));

            assertThatThrownBy(() -> holdService.cancelHold(HOLD_ID, OTHER_MEMBER_SUB, false))
                    .isInstanceOf(ForbiddenOperationException.class);
        }

        @Test
        @DisplayName("throws ConflictException when hold is not ACTIVE")
        void cancelHold_whenNotActive_throwsConflict() {
            final Hold hold = buildActiveHold(MEMBER_SUB);
            hold.setStatus(HoldStatus.FULFILLED);
            given(holdRepository.findById(HOLD_ID)).willReturn(Optional.of(hold));

            assertThatThrownBy(() -> holdService.cancelHold(HOLD_ID, MEMBER_SUB, false))
                    .isInstanceOf(ConflictException.class)
                    .hasMessageContaining("ACTIVE");
        }
    }

    private Hold buildActiveHold(String googleSub) {
        final Book book = Book.builder().title("1984").isbn13("9780451524935").build();
        book.setId(BOOK_ID);

        final Hold hold = Hold.builder()
                .book(book)
                .googleSub(googleSub)
                .status(HoldStatus.ACTIVE)
                .expiresAt(Instant.now().plus(3, ChronoUnit.DAYS))
                .build();
        hold.setId(HOLD_ID);
        hold.setCreatedAt(Instant.parse("2024-01-01T00:00:00Z"));
        return hold;
    }
}
