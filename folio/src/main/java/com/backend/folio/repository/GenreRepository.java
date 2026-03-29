package com.backend.folio.repository;

import com.backend.folio.model.Genre;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

/**
 * Repository for genre taxonomy.
 */
@Repository
public interface GenreRepository extends JpaRepository<Genre, UUID> {

    Optional<Genre> findBySlug(String slug);

    List<Genre> findAllByOrderByNameAsc();

    /**
     * Paginated genres ordered by display name. Sort from {@link Pageable} is ignored — name order is fixed in SQL.
     */
    @Query("SELECT g FROM Genre g ORDER BY g.name ASC")
    Page<Genre> findAllPagedOrderByName(Pageable pageable);
}
