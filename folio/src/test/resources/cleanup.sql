-- =============================================================================
-- Cleanup — executed after each integration test via @Sql
-- =============================================================================
-- Order matters: delete child rows before parent rows to respect FK constraints.

DELETE FROM loan_records;
DELETE FROM holds;
DELETE FROM reviews;
DELETE FROM reading_list_books;
DELETE FROM reading_lists;
DELETE FROM library_copies;
DELETE FROM book_authors;
DELETE FROM book_genres;
DELETE FROM books;
DELETE FROM authors;
DELETE FROM genres;
DELETE FROM publishers;
DELETE FROM member_profiles;
