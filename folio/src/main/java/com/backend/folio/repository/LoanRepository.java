package com.backend.folio.repository;

import com.backend.folio.model.LoanRecord;
import com.backend.folio.model.enums.LoanStatus;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

/**
 * Repository for loan record persistence and circulation queries.
 */
@Repository
public interface LoanRepository extends JpaRepository<LoanRecord, UUID> {

    /**
     * Checks if a user has an active loan for a specific book.
     */
    boolean existsByGoogleSubAndCopy_Book_IdAndStatus(String googleSub, UUID bookId, LoanStatus status);

    /**
     * Finds all active loans for a specific book.
     */
    List<LoanRecord> findByCopy_Book_IdAndStatus(UUID bookId, LoanStatus status);

    /**
     * Finds all loans for a specific user.
     */
    List<LoanRecord> findByGoogleSubOrderByLoanedAtDesc(String googleSub);

    /**
     * True when any copy of the book has an unreturned loan.
     */
    @Query("""
            SELECT COUNT(l) > 0 FROM LoanRecord l
            WHERE l.copy.book.id = :bookId AND l.returnedAt IS NULL
            """)
    boolean existsActiveLoanForBook(@Param("bookId") UUID bookId);

    /**
     * Active loans for a member with copy, book, and authors loaded for DTO mapping.
     * Uses {@link EntityGraph} so pagination does not multiply rows like a JOIN FETCH would.
     */
    @EntityGraph(attributePaths = {"copy", "copy.book", "copy.book.authors"})
    @Query("""
            SELECT l FROM LoanRecord l
            WHERE l.googleSub = :googleSub
              AND l.returnedAt IS NULL
            ORDER BY l.dueAt ASC
            """)
    Page<LoanRecord> findActiveLoansForUser(@Param("googleSub") String googleSub, Pageable pageable);

    /**
     * Paginated overdue loans (not returned, past due), ordered by due date.
     */
    @EntityGraph(attributePaths = {"copy", "copy.book"})
    @Query("""
            SELECT l FROM LoanRecord l
            WHERE l.returnedAt IS NULL
              AND l.dueAt < :now
            ORDER BY l.dueAt ASC
            """)
    Page<LoanRecord> findOverdueLoans(@Param("now") Instant now, Pageable pageable);

    @Query("""
            SELECT COUNT(l) > 0 FROM LoanRecord l
            WHERE l.copy.id = :copyId AND l.returnedAt IS NULL
            """)
    boolean existsActiveLoanForCopy(@Param("copyId") UUID copyId);

    @Query("""
            SELECT COUNT(l) > 0 FROM LoanRecord l
            WHERE l.copy.book.id = :bookId
              AND l.googleSub = :googleSub
              AND l.returnedAt IS NULL
            """)
    boolean existsActiveLoanByUserForBook(
            @Param("bookId") UUID bookId,
            @Param("googleSub") String googleSub);

    @Query("SELECT COUNT(l) FROM LoanRecord l WHERE l.returnedAt IS NULL")
    long countActiveLoans();

    @Query("SELECT COUNT(l) FROM LoanRecord l WHERE l.returnedAt IS NULL AND l.dueAt < :now")
    long countOverdueLoans(@Param("now") Instant now);

    @Query(
            value = """
                    SELECT g.name AS genre_name, g.slug AS genre_slug, COUNT(l.id) AS loan_count
                    FROM loan_records l
                    JOIN library_copies lc ON l.copy_id = lc.id
                    JOIN books b ON lc.book_id = b.id
                    JOIN book_genres bg ON b.id = bg.book_id
                    JOIN genres g ON bg.genre_id = g.id
                    GROUP BY g.id, g.name, g.slug
                    ORDER BY loan_count DESC
                    LIMIT 5
                    """,
            nativeQuery = true)
    List<Object[]> findTopGenresByLoanCount();

    @Query(
            value = """
                    SELECT DATE(loaned_at) AS loan_date, COUNT(*) AS cnt
                    FROM loan_records
                    WHERE loaned_at >= CURRENT_DATE - INTERVAL '6 days'
                    GROUP BY DATE(loaned_at)
                    ORDER BY loan_date ASC
                    """,
            nativeQuery = true)
    List<Object[]> findDailyLoanCountsLast7Days();
}
