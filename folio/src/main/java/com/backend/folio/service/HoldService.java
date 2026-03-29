package com.backend.folio.service;

import com.backend.folio.config.FolioProperties;
import com.backend.folio.dto.HoldBookRef;
import com.backend.folio.dto.HoldDto;
import com.backend.folio.dto.PageDto;
import com.backend.folio.exception.ConflictException;
import com.backend.folio.exception.ForbiddenOperationException;
import com.backend.folio.exception.ResourceNotFoundException;
import com.backend.folio.mapper.HoldMapper;
import com.backend.folio.model.Book;
import com.backend.folio.model.Hold;
import com.backend.folio.model.enums.HoldStatus;
import com.backend.folio.repository.BookRepository;
import com.backend.folio.repository.HoldRepository;
import com.backend.folio.repository.LibraryCopyRepository;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Manages hold requests: placement, cancellation, and queue fulfillment.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class HoldService {

    private final HoldRepository holdRepository;
    private final LibraryCopyRepository copyRepository;
    private final BookRepository bookRepository;
    private final MinioService minioService;
    private final FolioProperties props;
    private final HoldMapper holdMapper;

    /**
     * Places a hold when no copies are available. Queue position is 1-based FIFO by {@code createdAt}.
     *
     * @param bookId book to hold
     * @param googleSub member subject from the validated ID token
     * @return created hold as API DTO
     */
    @Transactional
    public HoldDto placeHold(UUID bookId, String googleSub) {
        log.debug("placeHold: bookId={}", bookId);

        final Book book = bookRepository
                .findById(bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Book", bookId));

        final int available = (int) copyRepository.countAvailableByBookId(bookId);
        if (available > 0) {
            throw new ConflictException(
                    available
                            + " copies are currently available. Borrow the book instead of placing a hold.");
        }

        holdRepository
                .findByBookIdAndGoogleSubAndStatus(bookId, googleSub, HoldStatus.ACTIVE)
                .ifPresent(
                        h -> {
                            throw new ConflictException("You already have an active hold on this book.");
                        });

        final long activeHolds = holdRepository.countActiveHoldsByUser(googleSub);
        if (activeHolds >= props.hold().maxConcurrentPerUser()) {
            throw new ConflictException(
                    "Maximum "
                            + props.hold().maxConcurrentPerUser()
                            + " concurrent holds allowed. Cancel an existing hold first.");
        }

        final int nextPosition = (int) holdRepository.countByBookIdAndStatus(bookId, HoldStatus.ACTIVE) + 1;

        final Hold hold = Hold.builder()
                .book(book)
                .googleSub(googleSub)
                .status(HoldStatus.ACTIVE)
                .expiresAt(Instant.now().plus(props.hold().expiryDays(), ChronoUnit.DAYS))
                .build();

        final Hold saved = holdRepository.save(hold);
        log.info("Hold placed: holdId={} bookId={} position={}", saved.getId(), bookId, nextPosition);
        return toDto(saved, nextPosition);
    }

    /**
     * Cancels an active hold. Members may cancel their own; staff may cancel any.
     *
     * @param holdId hold id
     * @param callerGoogleSub authenticated subject
     * @param callerIsLibrarian true when caller has LIBRARIAN or ADMIN
     */
    @Transactional
    public void cancelHold(UUID holdId, String callerGoogleSub, boolean callerIsLibrarian) {
        log.debug("cancelHold: holdId={}", holdId);

        final Hold hold = holdRepository
                .findById(holdId)
                .orElseThrow(() -> new ResourceNotFoundException("Hold", holdId));

        if (!hold.getGoogleSub().equals(callerGoogleSub) && !callerIsLibrarian) {
            throw new ForbiddenOperationException("You can only cancel your own holds.");
        }

        if (hold.getStatus() != HoldStatus.ACTIVE) {
            throw new ConflictException(
                    "Only ACTIVE holds can be cancelled. Current status: " + hold.getStatus());
        }

        hold.setStatus(HoldStatus.CANCELLED);
        holdRepository.save(hold);
        log.info("Hold cancelled: holdId={}", holdId);
    }

    /**
     * Fulfills the next hold in the queue when a copy becomes available (for example after a return).
     *
     * @param bookId book whose waitlist to advance
     */
    @Transactional
    public void fulfillNextHold(UUID bookId) {
        holdRepository
                .findFirstByBookIdAndStatusOrderByCreatedAtAsc(bookId, HoldStatus.ACTIVE)
                .ifPresent(
                        hold -> {
                            hold.setStatus(HoldStatus.FULFILLED);
                            holdRepository.save(hold);
                            log.info("Hold fulfilled: holdId={} bookId={}", hold.getId(), bookId);
                        });
    }

    /**
     * Paginated active holds for the signed-in member.
     *
     * @param googleSub member subject
     * @param pageable paging and sort (default should keep FIFO by placement time)
     * @return page of hold DTOs
     */
    @Transactional(readOnly = true)
    public PageDto<HoldDto> getMyHolds(String googleSub, Pageable pageable) {
        log.debug("getMyHolds: page={} size={}", pageable.getPageNumber(), pageable.getPageSize());

        final Page<Hold> page =
                holdRepository.findByGoogleSubAndStatusOrderByCreatedAtAsc(
                        googleSub, HoldStatus.ACTIVE, pageable);

        final Map<UUID, List<UUID>> orderByBook = new HashMap<>();
        final Page<HoldDto> mapped =
                page.map(
                        h -> {
                            final UUID bookId = h.getBook().getId();
                            final List<UUID> order = queueOrderCache(bookId, orderByBook);
                            return toDtoWithOrderedIds(h, order);
                        });

        return PageDto.from(mapped);
    }

    private HoldDto toDto(Hold hold, int queuePosition) {
        final Book book = hold.getBook();
        final String coverUrl = minioService.generatePresignedUrl(
                book.getCoverObjectKey(),
                Duration.ofMinutes(props.minio().presignedUrlTtlMinutes()));
        final HoldBookRef ref = new HoldBookRef(book.getId(), book.getTitle(), coverUrl);
        return holdMapper.toDto(hold, ref, queuePosition);
    }

    private HoldDto toDtoWithOrderedIds(Hold hold, List<UUID> orderedIdsForBook) {
        final int idx = orderedIdsForBook.indexOf(hold.getId());
        if (idx < 0) {
            throw new IllegalStateException("Hold missing from active queue ordering for book");
        }
        return toDto(hold, idx + 1);
    }

    private List<UUID> queueOrderCache(UUID bookId) {
        return holdRepository.findByBookIdAndStatusOrderByCreatedAtAsc(bookId, HoldStatus.ACTIVE).stream()
                .map(Hold::getId)
                .toList();
    }

    private List<UUID> queueOrderCache(UUID bookId, Map<UUID, List<UUID>> cache) {
        return cache.computeIfAbsent(bookId, this::queueOrderCache);
    }
}
