package com.backend.folio.repository;

import com.backend.folio.model.Book;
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
 * Repository for book catalog persistence, search, and filtering.
 */
@Repository
public interface BookRepository extends JpaRepository<Book, UUID> {

    /**
     * Full-text search against title and description using PostgreSQL {@code tsvector}.
     * Ranked by relevance; pagination uses limit/offset. Sort from {@link Pageable} is ignored
     * by callers because ordering is fixed in SQL.
     */
    @Query(
            value = """
                    SELECT b.* FROM books b
                    WHERE to_tsvector('english', b.title || ' ' || COALESCE(b.description, ''))
                          @@ plainto_tsquery('english', :query)
                    ORDER BY ts_rank(
                        to_tsvector('english', b.title || ' ' || COALESCE(b.description, '')),
                        plainto_tsquery('english', :query)
                    ) DESC
                    """,
            nativeQuery = true,
            countQuery = """
                    SELECT COUNT(*) FROM books b
                    WHERE to_tsvector('english', b.title || ' ' || COALESCE(b.description, ''))
                          @@ plainto_tsquery('english', :query)
                    """
    )
    Page<Book> searchByFullText(@Param("query") String query, Pageable pageable);

    @Query("""
            SELECT DISTINCT b FROM Book b
            JOIN b.genres g
            WHERE g.slug = :slug
            """)
    Page<Book> findByGenreSlug(@Param("slug") String slug, Pageable pageable);

    @Query("""
            SELECT DISTINCT b FROM Book b
            JOIN b.authors a
            WHERE a.id = :authorId
            """)
    Page<Book> findByAuthorId(@Param("authorId") UUID authorId, Pageable pageable);

    @EntityGraph(attributePaths = {"authors", "genres", "publisher"})
    Optional<Book> findWithDetailById(UUID id);

    boolean existsByIsbn13(String isbn13);

    @Query("SELECT COUNT(b) FROM Book b")
    long countAllBooks();
}
