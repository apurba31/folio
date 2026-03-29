package com.backend.folio.repository;

import com.backend.folio.model.LibraryCopy;
import com.backend.folio.model.enums.CopyStatus;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

/**
 * Repository for library copy persistence.
 */
@Repository
public interface LibraryCopyRepository extends JpaRepository<LibraryCopy, UUID> {

    /**
     * Finds the first available copy for a book.
     */
    Optional<LibraryCopy> findFirstByBookIdAndStatus(UUID bookId, CopyStatus status);

    /**
     * Counts copies of a book with a given status.
     */
    long countByBookIdAndStatus(UUID bookId, CopyStatus status);

    @Query("SELECT COUNT(c) FROM LibraryCopy c WHERE c.book.id = :bookId AND c.status = 'AVAILABLE'")
    long countAvailableByBookId(@Param("bookId") UUID bookId);

    @Query("SELECT COUNT(c) FROM LibraryCopy c WHERE c.book.id = :bookId")
    long countTotalByBookId(@Param("bookId") UUID bookId);

    /**
     * Available and total copy counts per book in one round trip (catalog list pages).
     *
     * @param bookIds book ids (must be non-empty for callers)
     * @return rows {@code [bookId, availableCount, totalCount]}
     */
    @Query(
            "SELECT c.book.id, SUM(CASE WHEN c.status = 'AVAILABLE' THEN 1 ELSE 0 END), COUNT(c) "
                    + "FROM LibraryCopy c WHERE c.book.id IN :bookIds GROUP BY c.book.id"
    )
    List<Object[]> aggregateCopyCountsByBookIds(@Param("bookIds") Collection<UUID> bookIds);

    @Query("SELECT COUNT(c) FROM LibraryCopy c")
    long countAllCopies();

    boolean existsByBarcode(String barcode);
}
