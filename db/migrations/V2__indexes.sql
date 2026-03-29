-- FK supporting indexes and common query pattern indexes.
-- PostgreSQL does not auto-index FK columns; explicit indexes are needed.

-- =========================================================
-- FK SUPPORTING INDEXES
-- =========================================================
CREATE INDEX idx_books_publisher_id ON books (publisher_id);
CREATE INDEX idx_book_authors_author_id ON book_authors (author_id);
CREATE INDEX idx_book_genres_genre_id ON book_genres (genre_id);
CREATE INDEX idx_library_copies_book_id ON library_copies (book_id);
CREATE INDEX idx_loan_records_copy_id ON loan_records (copy_id);
CREATE INDEX idx_loan_records_google_sub ON loan_records (google_sub);
CREATE INDEX idx_holds_book_id ON holds (book_id);
CREATE INDEX idx_holds_google_sub ON holds (google_sub);
CREATE INDEX idx_reviews_book_id ON reviews (book_id);
CREATE INDEX idx_reviews_google_sub ON reviews (google_sub);
CREATE INDEX idx_reading_lists_owner ON reading_lists (owner_google_sub);
CREATE INDEX idx_reading_list_books_book_id ON reading_list_books (book_id);

-- =========================================================
-- QUERY PATTERN INDEXES
-- =========================================================
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX idx_books_title_trgm ON books USING gin (title gin_trgm_ops);
CREATE INDEX idx_books_isbn13 ON books (isbn13);
CREATE INDEX idx_loan_records_status ON loan_records (status);
CREATE INDEX idx_loan_records_due_at ON loan_records (due_at) WHERE returned_at IS NULL;
CREATE INDEX idx_holds_status ON holds (status);
CREATE INDEX idx_reviews_rating ON reviews (rating);
CREATE INDEX idx_library_copies_status ON library_copies (status);
CREATE INDEX idx_member_profiles_email ON member_profiles (email);
