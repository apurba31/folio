package com.backend.folio.repository;

import com.backend.folio.model.Review;
import com.backend.folio.model.enums.ReviewStatus;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

/**
 * Repository for book reviews and aggregate rating queries.
 */
@Repository
public interface ReviewRepository extends JpaRepository<Review, UUID> {

    @Query(
            "SELECT COALESCE(AVG(CAST(r.rating AS double)), 0.0) FROM Review r "
                    + "WHERE r.book.id = :bookId AND r.status = 'PUBLISHED'"
    )
    double findAverageRatingByBookId(@Param("bookId") UUID bookId);

    @Query("SELECT COUNT(r) FROM Review r WHERE r.book.id = :bookId AND r.status = 'PUBLISHED'")
    long countPublishedByBookId(@Param("bookId") UUID bookId);

    /**
     * One query for all books on a page: avg rating and published review count per book.
     *
     * @param bookIds book ids (must be non-empty for callers)
     * @return rows {@code [bookId, avgRating, count]}
     */
    @Query(
            "SELECT r.book.id, AVG(CAST(r.rating AS double)), COUNT(r) FROM Review r "
                    + "WHERE r.book.id IN :bookIds AND r.status = 'PUBLISHED' GROUP BY r.book.id"
    )
    List<Object[]> aggregatePublishedReviewsByBookIds(@Param("bookIds") Collection<UUID> bookIds);

    Page<Review> findByBook_IdOrderByCreatedAtDesc(UUID bookId, Pageable pageable);

    Page<Review> findByBook_IdAndStatusOrderByCreatedAtDesc(
            UUID bookId, ReviewStatus status, Pageable pageable);

    Optional<Review> findByBook_IdAndGoogleSub(UUID bookId, String googleSub);

    /** Alias for {@link #findByBook_IdAndGoogleSub(UUID, String)} — matches spec naming. */
    default Optional<Review> findByBookIdAndGoogleSub(UUID bookId, String googleSub) {
        return findByBook_IdAndGoogleSub(bookId, googleSub);
    }

    /** Alias for {@link #findByBook_IdOrderByCreatedAtDesc(UUID, Pageable)}. */
    default Page<Review> findByBookIdOrderByCreatedAtDesc(UUID bookId, Pageable pageable) {
        return findByBook_IdOrderByCreatedAtDesc(bookId, pageable);
    }

    @Query("SELECT COUNT(r) FROM Review r WHERE r.status = 'FLAGGED'")
    long countFlaggedReviews();

    @Query("SELECT COUNT(r) FROM Review r")
    long countAllReviews();
}
