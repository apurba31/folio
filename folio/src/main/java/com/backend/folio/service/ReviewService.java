package com.backend.folio.service;

import com.backend.folio.dto.CreateReviewRequest;
import com.backend.folio.dto.PageDto;
import com.backend.folio.dto.ReviewDto;
import com.backend.folio.exception.ConflictException;
import com.backend.folio.exception.ForbiddenOperationException;
import com.backend.folio.exception.ResourceNotFoundException;
import com.backend.folio.mapper.ReviewMapper;
import com.backend.folio.model.MemberProfile;
import com.backend.folio.model.Review;
import com.backend.folio.model.enums.ReviewStatus;
import com.backend.folio.repository.BookRepository;
import com.backend.folio.repository.MemberProfileRepository;
import com.backend.folio.repository.ReviewRepository;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Book reviews: create, update, delete, list, and librarian moderation.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final BookRepository bookRepository;
    private final MemberProfileRepository profileRepository;
    private final ReviewMapper reviewMapper;
    private final CacheManager cacheManager;

    /**
     * Adds a published review for a book; evicts the book detail cache entry.
     *
     * @param bookId book id
     * @param googleSub caller subject
     * @param req rating and body
     * @return created review DTO
     */
    @Transactional
    @CacheEvict(value = "books-detail", key = "#bookId")
    public ReviewDto addReview(UUID bookId, String googleSub, CreateReviewRequest req) {
        log.debug("addReview: bookId={}", bookId);

        bookRepository
                .findById(bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Book", bookId));

        if (reviewRepository.findByBookIdAndGoogleSub(bookId, googleSub).isPresent()) {
            throw new ConflictException("You have already reviewed this book.");
        }

        final MemberProfile profile = profileRepository
                .findById(googleSub)
                .orElseThrow(() -> new ResourceNotFoundException("MemberProfile", googleSub));

        final String body = req.body() == null ? "" : req.body();
        final Review review = Review.builder()
                .book(bookRepository.getReferenceById(bookId))
                .googleSub(googleSub)
                .rating(req.rating())
                .content(body)
                .status(ReviewStatus.PUBLISHED)
                .build();

        final Review saved = reviewRepository.save(review);
        return reviewMapper.toDto(saved, profile);
    }

    /**
     * Updates the caller's review for a book; evicts the book detail cache entry.
     *
     * @param reviewId review id
     * @param bookId book id (must match the review's book)
     * @param callerGoogleSub caller subject
     * @param req new rating and optional body
     * @return updated DTO
     */
    @Transactional
    @CacheEvict(value = "books-detail", key = "#bookId")
    public ReviewDto updateReview(
            UUID reviewId, UUID bookId, String callerGoogleSub, CreateReviewRequest req) {
        log.debug("updateReview: reviewId={}", reviewId);

        final Review review = reviewRepository
                .findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Review", reviewId));

        if (!review.getBook().getId().equals(bookId)) {
            throw new ConflictException("Review does not belong to this book.");
        }

        if (!review.getGoogleSub().equals(callerGoogleSub)) {
            throw new ForbiddenOperationException("You can only edit your own reviews.");
        }

        review.setRating(req.rating());
        if (req.body() != null) {
            review.setContent(req.body());
        }

        final MemberProfile profile = profileRepository
                .findById(callerGoogleSub)
                .orElseThrow(() -> new ResourceNotFoundException("MemberProfile", callerGoogleSub));

        return reviewMapper.toDto(reviewRepository.save(review), profile);
    }

    /**
     * Deletes a review (owner or staff); evicts the book detail cache for that book.
     *
     * @param reviewId review id
     * @param callerGoogleSub caller subject
     * @param callerIsLibrarian true when caller is librarian or admin
     */
    @Transactional
    public void deleteReview(UUID reviewId, String callerGoogleSub, boolean callerIsLibrarian) {
        log.debug("deleteReview: reviewId={}", reviewId);

        final Review review = reviewRepository
                .findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Review", reviewId));

        if (!review.getGoogleSub().equals(callerGoogleSub) && !callerIsLibrarian) {
            throw new ForbiddenOperationException("You can only delete your own reviews.");
        }

        final UUID bookId = review.getBook().getId();
        reviewRepository.delete(review);
        evictBookDetail(bookId);
    }

    /**
     * Flags a review for moderation; evicts the book detail cache for that book.
     *
     * @param reviewId review id
     */
    @Transactional
    public void flagReview(UUID reviewId) {
        log.debug("flagReview: reviewId={}", reviewId);

        final Review review = reviewRepository
                .findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Review", reviewId));
        review.setStatus(ReviewStatus.FLAGGED);
        reviewRepository.save(review);
        evictBookDetail(review.getBook().getId());
    }

    /**
     * Paginated published reviews for a book, newest first.
     *
     * @param bookId book id
     * @param pageable page request
     * @return page of DTOs
     */
    @Transactional(readOnly = true)
    public PageDto<ReviewDto> getBookReviews(UUID bookId, Pageable pageable) {
        log.debug("getBookReviews: bookId={}", bookId);

        bookRepository
                .findById(bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Book", bookId));

        final Page<Review> reviews = reviewRepository.findByBook_IdAndStatusOrderByCreatedAtDesc(
                bookId, ReviewStatus.PUBLISHED, pageable);

        final List<String> subs =
                reviews.getContent().stream().map(Review::getGoogleSub).distinct().toList();
        final Map<String, MemberProfile> profileMap = profileRepository.findAllById(subs).stream()
                .collect(Collectors.toMap(MemberProfile::getGoogleSub, p -> p));

        return PageDto.from(reviews.map(r -> reviewMapper.toDto(
                r, profileMap.getOrDefault(r.getGoogleSub(), fallbackProfile()))));
    }

    private MemberProfile fallbackProfile() {
        final MemberProfile p = new MemberProfile();
        p.setDisplayName("Anonymous Reader");
        return p;
    }

    private void evictBookDetail(UUID bookId) {
        final Cache cache = cacheManager.getCache("books-detail");
        if (cache != null) {
            cache.evict(bookId);
        }
    }
}
