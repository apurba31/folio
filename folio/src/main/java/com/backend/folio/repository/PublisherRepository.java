package com.backend.folio.repository;

import com.backend.folio.model.Publisher;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * Repository for publishers.
 */
@Repository
public interface PublisherRepository extends JpaRepository<Publisher, UUID> {
}
