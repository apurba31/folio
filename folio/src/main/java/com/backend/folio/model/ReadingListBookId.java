package com.backend.folio.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Composite key for reading_list_books.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Embeddable
public class ReadingListBookId implements Serializable {

    @Column(name = "reading_list_id", nullable = false)
    private UUID readingListId;

    @Column(name = "book_id", nullable = false)
    private UUID bookId;

    /**
     * Compares composite keys by both columns.
     *
     * @param o object to compare
     * @return true when key columns are equal
     */
    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof ReadingListBookId that)) {
            return false;
        }
        return Objects.equals(readingListId, that.readingListId)
                && Objects.equals(bookId, that.bookId);
    }

    /**
     * Computes hash code from both columns.
     *
     * @return hash code
     */
    @Override
    public int hashCode() {
        return Objects.hash(readingListId, bookId);
    }
}
