package com.backend.folio.service;

import com.backend.folio.config.FolioProperties;
import com.backend.folio.dto.AddCopyRequest;
import com.backend.folio.dto.AdminStatsDto;
import com.backend.folio.dto.DayStatDto;
import com.backend.folio.dto.GenreStatDto;
import com.backend.folio.dto.LibraryCopyDto;
import com.backend.folio.dto.OverdueLoanDto;
import com.backend.folio.dto.PageDto;
import com.backend.folio.dto.UpdateCopyRequest;
import com.backend.folio.exception.ConflictException;
import com.backend.folio.exception.ResourceNotFoundException;
import com.backend.folio.mapper.AdminMapper;
import com.backend.folio.model.Book;
import com.backend.folio.model.LibraryCopy;
import com.backend.folio.model.LoanRecord;
import com.backend.folio.model.MemberProfile;
import com.backend.folio.model.enums.CopyStatus;
import com.backend.folio.repository.BookRepository;
import com.backend.folio.repository.LibraryCopyRepository;
import com.backend.folio.repository.LoanRepository;
import com.backend.folio.repository.MemberProfileRepository;
import com.backend.folio.repository.ReviewRepository;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import jakarta.validation.ValidationException;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Admin-only catalog and circulation reporting.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class AdminService {

    private final BookRepository bookRepository;
    private final LibraryCopyRepository copyRepository;
    private final LoanRepository loanRepository;
    private final ReviewRepository reviewRepository;
    private final MemberProfileRepository profileRepository;
    private final AdminMapper adminMapper;
    private final FolioProperties props;

    @Transactional(readOnly = true)
    @Cacheable("admin-stats")
    public AdminStatsDto getStats() {
        log.debug("getStats: computing admin stats");

        final Instant now = Instant.now();
        final Instant thirtyDaysAgo = now.minus(30, ChronoUnit.DAYS);

        final List<GenreStatDto> topGenres =
                loanRepository.findTopGenresByLoanCount().stream()
                        .map(
                                row ->
                                        new GenreStatDto(
                                                (String) row[0],
                                                (String) row[1],
                                                ((Number) row[2]).longValue()))
                        .toList();

        final Map<String, Long> rawDays =
                loanRepository.findDailyLoanCountsLast7Days().stream()
                        .collect(
                                Collectors.toMap(
                                        row -> row[0].toString(),
                                        row -> ((Number) row[1]).longValue()));

        final List<DayStatDto> last7Days =
                IntStream.range(0, 7)
                        .mapToObj(i -> LocalDate.now().minusDays(6 - i))
                        .map(
                                date ->
                                        new DayStatDto(
                                                date.toString(),
                                                rawDays.getOrDefault(date.toString(), 0L)))
                        .toList();

        return new AdminStatsDto(
                bookRepository.countAllBooks(),
                copyRepository.countAllCopies(),
                loanRepository.countActiveLoans(),
                loanRepository.countOverdueLoans(now),
                profileRepository.countActiveSince(thirtyDaysAgo),
                reviewRepository.countAllReviews(),
                reviewRepository.countFlaggedReviews(),
                topGenres,
                last7Days);
    }

    @Transactional(readOnly = true)
    public PageDto<OverdueLoanDto> getOverdueLoans(Pageable pageable) {
        log.debug("getOverdueLoans: pageable={}", pageable);

        final Page<LoanRecord> loans =
                loanRepository.findOverdueLoans(Instant.now(), pageable);

        final List<String> subs =
                loans.getContent().stream().map(LoanRecord::getGoogleSub).distinct().toList();
        final Map<String, String> nameMap =
                subs.isEmpty()
                        ? Map.of()
                        : profileRepository.findAllById(subs).stream()
                                .collect(
                                        Collectors.toMap(
                                                MemberProfile::getGoogleSub,
                                                MemberProfile::getDisplayName));

        final Instant now = Instant.now();
        return PageDto.from(
                loans.map(
                        loan -> {
                            final long daysOverdue =
                                    Math.max(0, ChronoUnit.DAYS.between(loan.getDueAt(), now));
                            final int fineCents =
                                    (int)
                                            Math.min(
                                                    Integer.MAX_VALUE,
                                                    daysOverdue
                                                            * (long) props.loan().fineCentsPerDay());
                            return new OverdueLoanDto(
                                    loan.getId(),
                                    loan.getCopy().getBook().getTitle(),
                                    nameMap.getOrDefault(loan.getGoogleSub(), "Unknown Member"),
                                    loan.getDueAt(),
                                    daysOverdue,
                                    fineCents);
                        }));
    }

    @Transactional
    @CacheEvict(value = "admin-stats", allEntries = true)
    public LibraryCopyDto addCopy(AddCopyRequest req) {
        log.debug("addCopy: bookId={}", req.bookId());

        final Book book =
                bookRepository
                        .findById(req.bookId())
                        .orElseThrow(() -> new ResourceNotFoundException("Book", req.bookId()));

        if (copyRepository.existsByBarcode(req.barcode())) {
            throw new ConflictException("A copy with this barcode already exists.");
        }

        final CopyStatus status = req.status() != null ? req.status() : CopyStatus.AVAILABLE;

        final LibraryCopy copy =
                LibraryCopy.builder()
                        .book(book)
                        .barcode(req.barcode().trim())
                        .status(status)
                        .build();

        return adminMapper.toLibraryCopyDto(copyRepository.save(copy));
    }

    @Transactional
    @CacheEvict(value = "admin-stats", allEntries = true)
    public LibraryCopyDto updateCopy(UUID copyId, UpdateCopyRequest req) {
        log.debug("updateCopy: copyId={}", copyId);

        final LibraryCopy copy =
                copyRepository
                        .findById(copyId)
                        .orElseThrow(() -> new ResourceNotFoundException("LibraryCopy", copyId));

        if (req.barcode() != null) {
            final String trimmed = req.barcode().trim();
            if (trimmed.isEmpty()) {
                throw new ValidationException("Barcode cannot be empty.");
            }
            if (!trimmed.equals(copy.getBarcode()) && copyRepository.existsByBarcode(trimmed)) {
                throw new ConflictException("A copy with this barcode already exists.");
            }
            copy.setBarcode(trimmed);
        }
        if (req.status() != null) {
            copy.setStatus(req.status());
        }

        return adminMapper.toLibraryCopyDto(copyRepository.save(copy));
    }

    @Transactional
    @CacheEvict(value = "admin-stats", allEntries = true)
    public void deleteCopy(UUID copyId) {
        log.debug("deleteCopy: copyId={}", copyId);

        final LibraryCopy copy =
                copyRepository
                        .findById(copyId)
                        .orElseThrow(() -> new ResourceNotFoundException("LibraryCopy", copyId));

        if (loanRepository.existsActiveLoanForCopy(copyId)) {
            throw new ConflictException(
                    "Cannot decommission a copy that is currently on loan.");
        }

        copyRepository.delete(copy);
        log.info("Copy decommissioned: copyId={}", copyId);
    }
}
