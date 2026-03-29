package com.backend.folio.repository;

import com.backend.folio.model.Author;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * Repository for author profiles.
 */
@Repository
public interface AuthorRepository extends JpaRepository<Author, UUID> {

    Page<Author> findAllByOrderByLastNameAscFirstNameAsc(Pageable pageable);
}
