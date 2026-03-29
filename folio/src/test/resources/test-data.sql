-- =============================================================================
-- Test seed data — loaded before each integration test via @Sql
-- =============================================================================

-- Member profiles
INSERT INTO member_profiles (google_sub, email, display_name, avatar_url, role, membership_tier, join_date, is_active, last_seen_at, created_at, updated_at, created_by_google_sub, updated_by_google_sub)
VALUES
  ('test-google-sub-001', 'member@example.com', 'Test Member', NULL, 'ROLE_MEMBER', 'BASIC', '2024-01-01', true, NOW(), NOW(), NOW(), 'system', 'system'),
  ('test-google-sub-librarian', 'librarian@example.com', 'Test Librarian', NULL, 'ROLE_LIBRARIAN', 'BASIC', '2024-01-01', true, NOW(), NOW(), NOW(), 'system', 'system'),
  ('test-google-sub-admin', 'admin@example.com', 'Test Admin', NULL, 'ROLE_ADMIN', 'BASIC', '2024-01-01', true, NOW(), NOW(), NOW(), 'system', 'system');

-- Publishers
INSERT INTO publishers (id, name, country, created_at, updated_at) VALUES
  ('a0000000-0000-0000-0000-000000000001', 'Penguin Books', 'UK', NOW(), NOW());

-- Authors
INSERT INTO authors (id, first_name, last_name, bio, birth_year, created_at, updated_at) VALUES
  ('b0000000-0000-0000-0000-000000000001', 'George', 'Orwell', 'English novelist and essayist.', 1903, NOW(), NOW()),
  ('b0000000-0000-0000-0000-000000000002', 'Aldous', 'Huxley', 'English writer and philosopher.', 1894, NOW(), NOW());

-- Genres
INSERT INTO genres (id, name, slug, created_at, updated_at) VALUES
  ('c0000000-0000-0000-0000-000000000001', 'Fiction', 'fiction', NOW(), NOW()),
  ('c0000000-0000-0000-0000-000000000002', 'Dystopian', 'dystopian', NOW(), NOW());

-- Books
INSERT INTO books (id, title, isbn13, description, published_date, format, cover_object_key, publisher_id, created_at, updated_at, created_by_google_sub, updated_by_google_sub) VALUES
  ('d0000000-0000-0000-0000-000000000001', '1984', '9780451524935', 'A dystopian social science fiction novel.', '1949-06-08', 'PAPERBACK', NULL, 'a0000000-0000-0000-0000-000000000001', NOW(), NOW(), 'system', 'system'),
  ('d0000000-0000-0000-0000-000000000002', 'Brave New World', '9780060850524', 'A dystopian novel set in a futuristic society.', '1932-01-01', 'PAPERBACK', NULL, 'a0000000-0000-0000-0000-000000000001', NOW(), NOW(), 'system', 'system');

-- Book-Author associations
INSERT INTO book_authors (book_id, author_id) VALUES
  ('d0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001'),
  ('d0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000002');

-- Book-Genre associations
INSERT INTO book_genres (book_id, genre_id) VALUES
  ('d0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001'),
  ('d0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000002'),
  ('d0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000001'),
  ('d0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000002');

-- Library copies
INSERT INTO library_copies (id, book_id, barcode, status, created_at, updated_at, created_by_google_sub, updated_by_google_sub) VALUES
  ('e0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', 'FOLIO-1984-001', 'AVAILABLE', NOW(), NOW(), 'system', 'system'),
  ('e0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000001', 'FOLIO-1984-002', 'ON_LOAN', NOW(), NOW(), 'system', 'system'),
  ('e0000000-0000-0000-0000-000000000003', 'd0000000-0000-0000-0000-000000000002', 'FOLIO-BNW-001', 'AVAILABLE', NOW(), NOW(), 'system', 'system');

-- Active loan (for copy 2 of 1984)
INSERT INTO loan_records (id, copy_id, google_sub, loaned_at, due_at, returned_at, status, created_at, updated_at, created_by_google_sub, updated_by_google_sub) VALUES
  ('f0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000002', 'test-google-sub-001', NOW() - INTERVAL '7 days', NOW() + INTERVAL '7 days', NULL, 'ACTIVE', NOW(), NOW(), 'system', 'system');
