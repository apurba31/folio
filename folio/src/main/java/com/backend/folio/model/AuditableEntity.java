package com.backend.folio.model;

import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import lombok.Getter;
import lombok.Setter;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/**
 * Base entity with creator/updater Google subject tracking.
 */
@Getter
@Setter
@MappedSuperclass
public abstract class AuditableEntity extends BaseEntity {

    private String createdByGoogleSub;
    private String updatedByGoogleSub;

    /**
     * Sets audit fields before insert.
     */
    @PrePersist
    public void prePersist() {
        final String currentGoogleSub = currentGoogleSub();
        if (createdByGoogleSub == null) {
            createdByGoogleSub = currentGoogleSub;
        }
        updatedByGoogleSub = currentGoogleSub;
    }

    /**
     * Updates audit field before update.
     */
    @PreUpdate
    public void preUpdate() {
        updatedByGoogleSub = currentGoogleSub();
    }

    private String currentGoogleSub() {
        final Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null ? authentication.getName() : "system";
    }
}
