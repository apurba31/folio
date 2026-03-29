package com.backend.folio.repository;

import com.backend.folio.model.Hold;
import com.backend.folio.model.enums.HoldStatus;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

/**
 * Repository for hold request persistence.
 */
@Repository
public interface HoldRepository extends JpaRepository<Hold, UUID> {

    /**
     * Paginated active holds for a member, earliest placed first (FIFO).
     */
    @EntityGraph(attributePaths = "book")
    Page<Hold> findByGoogleSubAndStatusOrderByCreatedAtAsc(
            String googleSub, HoldStatus status, Pageable pageable);

    /**
     * Looks up an active hold for a specific book and member.
     */
    Optional<Hold> findByBookIdAndGoogleSubAndStatus(
            UUID bookId, String googleSub, HoldStatus status);

    /**
     * Counts active holds for a user.
     */
    @Query("SELECT COUNT(h) FROM Hold h WHERE h.googleSub = :googleSub AND h.status = 'ACTIVE'")
    long countActiveHoldsByUser(@Param("googleSub") String googleSub);

    /**
     * Next person in the waitlist (oldest active hold by placement time).
     */
    Optional<Hold> findFirstByBookIdAndStatusOrderByCreatedAtAsc(UUID bookId, HoldStatus status);

    /**
     * All active holds for a book in queue order (for computing positions).
     */
    List<Hold> findByBookIdAndStatusOrderByCreatedAtAsc(UUID bookId, HoldStatus status);

    /**
     * Active hold count per book (used when assigning the next queue slot).
     */
    long countByBookIdAndStatus(UUID bookId, HoldStatus status);
}
