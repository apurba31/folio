package com.backend.folio.model;

import com.backend.folio.model.enums.MemberRole;
import com.backend.folio.model.enums.MembershipTier;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Objects;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/**
 * Member profile with role persisted in the application database.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "member_profiles")
public class MemberProfile {

    @Id
    @Column(name = "google_sub", nullable = false, updatable = false)
    private String googleSub;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String displayName;

    private String avatarUrl;

    /** Member-editable biography; synced Google profile does not overwrite this. */
    private String bio;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private MemberRole role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private MembershipTier membershipTier;

    @Column(nullable = false)
    private LocalDate joinDate;

    @Column(nullable = false)
    private boolean isActive;

    @Column(nullable = false)
    private Instant lastSeenAt;

    private Instant createdAt;
    private Instant updatedAt;
    private String createdByGoogleSub;
    private String updatedByGoogleSub;

    /**
     * Sets audit values before initial insert.
     */
    @PrePersist
    public void prePersist() {
        final Instant now = Instant.now();
        final String actor = currentGoogleSub();
        if (createdAt == null) {
            createdAt = now;
        }
        updatedAt = now;
        if (createdByGoogleSub == null) {
            createdByGoogleSub = actor;
        }
        updatedByGoogleSub = actor;
    }

    /**
     * Updates audit fields before update.
     */
    @PreUpdate
    public void preUpdate() {
        updatedAt = Instant.now();
        updatedByGoogleSub = currentGoogleSub();
    }

    /**
     * Compares profiles by primary key only.
     *
     * @param o object to compare
     * @return true when ids match
     */
    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof MemberProfile that)) {
            return false;
        }
        return googleSub != null && Objects.equals(googleSub, that.googleSub);
    }

    /**
     * Computes hash code from primary key.
     *
     * @return hash code
     */
    @Override
    public int hashCode() {
        return Objects.hash(googleSub);
    }

    private String currentGoogleSub() {
        final Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null ? authentication.getName() : "system";
    }
}
