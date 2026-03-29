package com.backend.folio.repository;

import com.backend.folio.model.MemberProfile;
import java.time.Instant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

/**
 * Repository for member profile persistence.
 */
@Repository
public interface MemberProfileRepository extends JpaRepository<MemberProfile, String> {

    @Query("SELECT COUNT(m) FROM MemberProfile m WHERE m.isActive = true AND m.lastSeenAt >= :since")
    long countActiveSince(@Param("since") Instant since);
}
