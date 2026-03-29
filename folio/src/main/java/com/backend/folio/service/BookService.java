package com.backend.folio.service;

import com.backend.folio.config.FolioProperties;
import com.backend.folio.dto.BookCreateRequest;
import com.backend.folio.dto.BookDetailDto;
import com.backend.folio.dto.BookSummaryDto;
import com.backend.folio.dto.BookUpdateRequest;
import com.backend.folio.dto.CoverUploadResponse;
import com.backend.folio.dto.PageDto;
import com.backend.folio.exception.ConflictException;
import com.backend.folio.exception.ResourceNotFoundException;
import com.backend.folio.mapper.BookMapper;
import com.backend.folio.model.Author;
import com.backend.folio.model.Book;
import com.backend.folio.model.Genre;
import com.backend.folio.model.Publisher;
import com.backend.folio.model.enums.BookFormat;
import com.backend.folio.repository.AuthorRepository;
import com.backend.folio.repository.BookRepository;
import com.backend.folio.repository.GenreRepository;
import com.backend.folio.repository.LibraryCopyRepository;
import com.backend.folio.repository.LoanRepository;
import com.backend.folio.repository.PublisherRepository;
import com.backend.folio.repository.ReviewRepository;
import jakarta.validation.Valid;
import java.time.Duration;
import java.time.LocalDate;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.multipart.MultipartFile;

/**
 * Catalog operations for books: search, detail, and librarian/admin writes.
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Validated
public class BookService {

    private final BookRepository bookRepository;
    private final AuthorRepository authorRepository;
    private final GenreRepository genreRepository;
    private final PublisherRepository publisherRepository;
    private final LoanRepository loanRepository;
    private final LibraryCopyRepository copyRepository;
    private final ReviewRepository reviewRepository;
    private final BookMapper bookMapper;
    private final MinioService minioService;
    private final FolioProperties props;

    /**
     * Loads a single book with authors, genres, publisher, and computed fields.
     *
     * @param id book id
     * @return detail DTO
     */
    @Transactional(readOnly = true)
    @Cacheable(value = "books-detail", key = "#id")
    public BookDetailDto getBookById(UUID id) {
        log.debug("getBookById: id={}", id);
        final Book book = bookRepository
                .findWithDetailById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Book", id));
        return buildDetailDto(book);
    }

    /**
     * Lists or searches books using full-text query, genre slug, author id, or all.
     *
     * @param query full-text query (optional)
     * @param genre genre slug (optional)
     * @param authorId author id (optional)
     * @param pageable paging and sort (sort ignored for full-text path)
     * @return page of summaries
     */
    @Transactional(readOnly = true)
    public PageDto<BookSummaryDto> searchBooks(String query, String genre, UUID authorId, Pageable pageable) {
        log.debug("searchBooks: query={}, genre={}, authorId={}", query, genre, authorId);

        final Page<Book> page;
        if (query != null && !query.isBlank()) {
            // Native FTS query already defines ordering; avoid appending Pageable sort (invalid SQL).
            final Pageable ftsPageable = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize());
            page = bookRepository.searchByFullText(query.trim(), ftsPageable);
        } else if (genre != null && !genre.isBlank()) {
            page = bookRepository.findByGenreSlug(genre, pageable);
        } else if (authorId != null) {
            page = bookRepository.findByAuthorId(authorId, pageable);
        } else {
            page = bookRepository.findAll(pageable);
        }

        final List<Book> books = page.getContent();
        final Map<UUID, ReviewStats> reviewByBookId;
        final Map<UUID, CopyStats> copiesByBookId;
        final Map<String, String> urlByKey;
        final Duration presignTtl = Duration.ofMinutes(props.minio().presignedUrlTtlMinutes());
        if (books.isEmpty()) {
            reviewByBookId = Map.of();
            copiesByBookId = Map.of();
            urlByKey = Map.of();
        } else {
            final List<UUID> bookIds = books.stream().map(Book::getId).toList();
            reviewByBookId = loadReviewAggregates(bookIds);
            copiesByBookId = loadCopyAggregates(bookIds);
            final Set<String> coverKeys =
                    books.stream()
                            .map(Book::getCoverObjectKey)
                            .filter(k -> k != null && !k.isBlank())
                            .collect(Collectors.toSet());
            urlByKey = minioService.presignGetUrls(coverKeys, presignTtl);
        }

        final Page<BookSummaryDto> dtoPage =
                page.map(book -> mapBookToSummary(book, reviewByBookId, copiesByBookId, urlByKey));
        return PageDto.from(dtoPage);
    }

    /**
     * Creates a new book after validating ISBN uniqueness and referenced entities.
     *
     * @param req create payload
     * @return created book detail
     */
    @Transactional
    @CacheEvict(value = {"books-list"}, allEntries = true)
    public BookDetailDto createBook(@Valid BookCreateRequest req) {
        log.debug("createBook: isbn={}", req.isbn());

        if (bookRepository.existsByIsbn13(req.isbn())) {
            throw new ConflictException("A book with ISBN " + req.isbn() + " already exists");
        }

        final List<Author> authors = authorRepository.findAllById(req.authorIds());
        if (authors.size() != req.authorIds().size()) {
            throw new ResourceNotFoundException("One or more author IDs not found");
        }

        final List<Genre> genres = genreRepository.findAllById(req.genreIds());
        if (genres.size() != req.genreIds().size()) {
            throw new ResourceNotFoundException("One or more genre IDs not found");
        }

        final Publisher publisher = req.publisherId() != null
                ? publisherRepository
                        .findById(req.publisherId())
                        .orElseThrow(() -> new ResourceNotFoundException("Publisher", req.publisherId()))
                : null;

        final Book book = Book.builder()
                .isbn13(req.isbn())
                .title(req.title())
                .subtitle(req.subtitle())
                .description(req.description())
                .publishedDate(
                        req.publishedYear() != null ? LocalDate.of(req.publishedYear(), 1, 1) : null)
                .pageCount(req.pageCount())
                .language(req.language() != null ? req.language() : "en")
                .format(BookFormat.PAPERBACK)
                .publisher(publisher)
                .authors(new HashSet<>(authors))
                .genres(new HashSet<>(genres))
                .build();

        final Book saved = bookRepository.save(book);
        bookRepository.flush();
        final Book detailed = bookRepository.findWithDetailById(saved.getId()).orElse(saved);
        log.info("Book created: id={} isbn={}", detailed.getId(), detailed.getIsbn13());
        return buildDetailDto(detailed);
    }

    /**
     * Applies a partial update to book metadata and optionally replaces authors, genres, or publisher.
     *
     * @param id book id
     * @param req update payload
     * @return updated detail
     */
    @Transactional
    @CacheEvict(value = {"books-detail", "books-list"}, key = "#id")
    public BookDetailDto updateBook(UUID id, @Valid BookUpdateRequest req) {
        log.debug("updateBook: id={}", id);

        final Book book = bookRepository
                .findWithDetailById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Book", id));

        if (req.title() != null) {
            book.setTitle(req.title());
        }
        if (req.subtitle() != null) {
            book.setSubtitle(req.subtitle());
        }
        if (req.description() != null) {
            book.setDescription(req.description());
        }
        if (req.publishedYear() != null) {
            book.setPublishedDate(LocalDate.of(req.publishedYear(), 1, 1));
        }
        if (req.pageCount() != null) {
            book.setPageCount(req.pageCount());
        }
        if (req.language() != null) {
            book.setLanguage(req.language());
        }

        if (req.authorIds() != null && !req.authorIds().isEmpty()) {
            final List<Author> authors = authorRepository.findAllById(req.authorIds());
            if (authors.size() != req.authorIds().size()) {
                throw new ResourceNotFoundException("One or more author IDs not found");
            }
            book.setAuthors(new HashSet<>(authors));
        }
        if (req.genreIds() != null && !req.genreIds().isEmpty()) {
            final List<Genre> genres = genreRepository.findAllById(req.genreIds());
            if (genres.size() != req.genreIds().size()) {
                throw new ResourceNotFoundException("One or more genre IDs not found");
            }
            book.setGenres(new HashSet<>(genres));
        }
        if (req.publisherId() != null) {
            final Publisher p = publisherRepository
                    .findById(req.publisherId())
                    .orElseThrow(() -> new ResourceNotFoundException("Publisher", req.publisherId()));
            book.setPublisher(p);
        }

        return buildDetailDto(bookRepository.save(book));
    }

    /**
     * Deletes a book when no active loans exist and removes its cover object if present.
     *
     * @param id book id
     */
    @Transactional
    @CacheEvict(value = {"books-detail", "books-list"}, allEntries = true)
    public void deleteBook(UUID id) {
        log.debug("deleteBook: id={}", id);

        final Book book = bookRepository
                .findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Book", id));

        if (loanRepository.existsActiveLoanForBook(id)) {
            throw new ConflictException(
                    "Cannot delete book with active loans. Return all copies first.");
        }

        if (book.getCoverObjectKey() != null) {
            minioService.deleteBookCover(book.getCoverObjectKey());
        }

        bookRepository.delete(book);
        log.info("Book deleted: id={}", id);
    }

    /**
     * Uploads or replaces the cover image for a book and returns a presigned download URL.
     *
     * @param bookId book id
     * @param file multipart image
     * @return presigned URL and object key
     */
    @Transactional
    @CacheEvict(value = "books-detail", key = "#bookId")
    public CoverUploadResponse uploadCover(UUID bookId, MultipartFile file) {
        log.debug("uploadCover: bookId={}", bookId);

        final Book book = bookRepository
                .findById(bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Book", bookId));

        if (book.getCoverObjectKey() != null) {
            minioService.deleteBookCover(book.getCoverObjectKey());
        }

        final String newKey = minioService.uploadBookCover(bookId, file);
        book.setCoverObjectKey(newKey);
        bookRepository.save(book);

        final String presignedUrl = minioService.generatePresignedUrl(
                newKey,
                Duration.ofMinutes(props.minio().presignedUrlTtlMinutes()));

        log.info("Cover uploaded for bookId={} key={}", bookId, newKey);
        return new CoverUploadResponse(presignedUrl, newKey);
    }

    private BookSummaryDto mapBookToSummary(
            Book book,
            Map<UUID, ReviewStats> reviewByBookId,
            Map<UUID, CopyStats> copiesByBookId,
            Map<String, String> urlByKey) {
        final UUID id = book.getId();
        final ReviewStats rev = reviewByBookId.getOrDefault(id, ReviewStats.EMPTY);
        final CopyStats cp = copiesByBookId.getOrDefault(id, CopyStats.EMPTY_SUMMARY);
        final String key = book.getCoverObjectKey();
        final String url = key == null || key.isBlank() ? null : urlByKey.get(key);
        final BookSummaryDto base = bookMapper.toSummaryDto(book);
        return bookMapper.withComputedSummary(base, url, rev.avg(), rev.count(), cp.available());
    }

    private Map<UUID, ReviewStats> loadReviewAggregates(Collection<UUID> bookIds) {
        if (bookIds.isEmpty()) {
            return Map.of();
        }
        final List<Object[]> rows = reviewRepository.aggregatePublishedReviewsByBookIds(bookIds);
        final Map<UUID, ReviewStats> map = new HashMap<>();
        for (Object[] row : rows) {
            final UUID bookId = (UUID) row[0];
            final double avg = ((Number) row[1]).doubleValue();
            final long count = ((Number) row[2]).longValue();
            map.put(bookId, new ReviewStats(avg, count));
        }
        return map;
    }

    private Map<UUID, CopyStats> loadCopyAggregates(Collection<UUID> bookIds) {
        if (bookIds.isEmpty()) {
            return Map.of();
        }
        final List<Object[]> rows = copyRepository.aggregateCopyCountsByBookIds(bookIds);
        final Map<UUID, CopyStats> map = new HashMap<>();
        for (Object[] row : rows) {
            final UUID bookId = (UUID) row[0];
            final int available = ((Number) row[1]).intValue();
            final int total = ((Number) row[2]).intValue();
            map.put(bookId, new CopyStats(available, total));
        }
        return map;
    }

    private record ReviewStats(double avg, long count) {
        private static final ReviewStats EMPTY = new ReviewStats(0.0, 0L);
    }

    private record CopyStats(int available, int total) {
        private static final CopyStats EMPTY_SUMMARY = new CopyStats(0, 0);
    }

    private BookDetailDto buildDetailDto(Book book) {
        final String url = minioService.generatePresignedUrl(
                book.getCoverObjectKey(),
                Duration.ofMinutes(props.minio().presignedUrlTtlMinutes()));
        final double avg = reviewRepository.findAverageRatingByBookId(book.getId());
        final long count = reviewRepository.countPublishedByBookId(book.getId());
        final int available = (int) copyRepository.countAvailableByBookId(book.getId());
        final int total = (int) copyRepository.countTotalByBookId(book.getId());
        final BookDetailDto base = bookMapper.toDetailDto(book);
        return bookMapper.withComputedDetail(base, url, avg, count, available, total);
    }
}
