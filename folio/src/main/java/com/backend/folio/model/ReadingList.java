package com.backend.folio.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import java.util.HashSet;
import java.util.Set;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * User-owned reading list entity.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "reading_lists")
public class ReadingList extends AuditableEntity {

    @Column(name = "owner_google_sub", nullable = false)
    private String ownerGoogleSub;

    @Column(nullable = false)
    private String name;

    @Builder.Default
    @OneToMany(mappedBy = "readingList", fetch = FetchType.LAZY)
    private Set<ReadingListBook> books = new HashSet<>();
}
