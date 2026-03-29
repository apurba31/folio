-- Folio initial schema
-- Matches JPA entities exactly. Hibernate ddl-auto=validate will verify on startup.
-- Enums are stored as VARCHAR (Hibernate @Enumerated(STRING)), not Postgres enum types.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =========================================================
-- REUSABLE TRIGGER FUNCTION
-- =========================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =========================================================
-- CORE IDENTITY / MEMBERS
-- =========================================================
CREATE TABLE member_profiles (
  google_sub VARCHAR(255) PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  display_name VARCHAR(255) NOT NULL,
  avatar_url TEXT,
  role VARCHAR(50) NOT NULL DEFAULT 'ROLE_MEMBER',
  membership_tier VARCHAR(50) NOT NULL DEFAULT 'BASIC',
  join_date DATE NOT NULL DEFAULT CURRENT_DATE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_seen_at TIMESTAMP NOT NULL DEFAULT now(),
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now(),
  created_by_google_sub VARCHAR(255),
  updated_by_google_sub VARCHAR(255)
);

CREATE TRIGGER trg_member_profiles_updated_at
BEFORE UPDATE ON member_profiles
FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =========================================================
-- PUBLISHERS
-- =========================================================
CREATE TABLE publishers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) UNIQUE NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now(),
  created_by_google_sub VARCHAR(255),
  updated_by_google_sub VARCHAR(255)
);

CREATE TRIGGER trg_publishers_updated_at
BEFORE UPDATE ON publishers
FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =========================================================
-- AUTHORS
-- =========================================================
CREATE TABLE authors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  bio TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now(),
  created_by_google_sub VARCHAR(255),
  updated_by_google_sub VARCHAR(255)
);

CREATE TRIGGER trg_authors_updated_at
BEFORE UPDATE ON authors
FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =========================================================
-- GENRES
-- =========================================================
CREATE TABLE genres (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) UNIQUE NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now(),
  created_by_google_sub VARCHAR(255),
  updated_by_google_sub VARCHAR(255)
);

CREATE TRIGGER trg_genres_updated_at
BEFORE UPDATE ON genres
FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =========================================================
-- BOOKS
-- =========================================================
CREATE TABLE books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(500) NOT NULL,
  isbn13 VARCHAR(13) UNIQUE NOT NULL,
  description TEXT,
  published_date DATE,
  format VARCHAR(50) NOT NULL,
  cover_object_key TEXT,
  publisher_id UUID,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now(),
  created_by_google_sub VARCHAR(255),
  updated_by_google_sub VARCHAR(255),
  CONSTRAINT fk_books_publisher
    FOREIGN KEY (publisher_id)
    REFERENCES publishers (id)
    ON DELETE SET NULL
);

CREATE TRIGGER trg_books_updated_at
BEFORE UPDATE ON books
FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =========================================================
-- MANY-TO-MANY: BOOK <-> AUTHORS
-- =========================================================
CREATE TABLE book_authors (
  book_id UUID NOT NULL,
  author_id UUID NOT NULL,
  PRIMARY KEY (book_id, author_id),
  CONSTRAINT fk_book_authors_book
    FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE CASCADE,
  CONSTRAINT fk_book_authors_author
    FOREIGN KEY (author_id) REFERENCES authors (id) ON DELETE CASCADE
);

-- =========================================================
-- MANY-TO-MANY: BOOK <-> GENRES
-- =========================================================
CREATE TABLE book_genres (
  book_id UUID NOT NULL,
  genre_id UUID NOT NULL,
  PRIMARY KEY (book_id, genre_id),
  CONSTRAINT fk_book_genres_book
    FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE CASCADE,
  CONSTRAINT fk_book_genres_genre
    FOREIGN KEY (genre_id) REFERENCES genres (id) ON DELETE RESTRICT
);

-- =========================================================
-- LIBRARY COPIES
-- =========================================================
CREATE TABLE library_copies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL,
  barcode VARCHAR(255) UNIQUE NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'AVAILABLE',
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now(),
  created_by_google_sub VARCHAR(255),
  updated_by_google_sub VARCHAR(255),
  CONSTRAINT fk_library_copies_book
    FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE RESTRICT
);

CREATE TRIGGER trg_library_copies_updated_at
BEFORE UPDATE ON library_copies
FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =========================================================
-- LOAN RECORDS
-- =========================================================
CREATE TABLE loan_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  copy_id UUID NOT NULL,
  google_sub VARCHAR(255) NOT NULL,
  loaned_at TIMESTAMP NOT NULL DEFAULT now(),
  due_at TIMESTAMP NOT NULL,
  returned_at TIMESTAMP,
  status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now(),
  created_by_google_sub VARCHAR(255),
  updated_by_google_sub VARCHAR(255),
  CONSTRAINT fk_loan_records_copy
    FOREIGN KEY (copy_id) REFERENCES library_copies (id) ON DELETE RESTRICT,
  CONSTRAINT fk_loan_records_member
    FOREIGN KEY (google_sub) REFERENCES member_profiles (google_sub) ON DELETE RESTRICT
);

CREATE TRIGGER trg_loan_records_updated_at
BEFORE UPDATE ON loan_records
FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =========================================================
-- HOLDS
-- =========================================================
CREATE TABLE holds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL,
  google_sub VARCHAR(255) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now(),
  created_by_google_sub VARCHAR(255),
  updated_by_google_sub VARCHAR(255),
  CONSTRAINT fk_holds_book
    FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE CASCADE,
  CONSTRAINT fk_holds_member
    FOREIGN KEY (google_sub) REFERENCES member_profiles (google_sub) ON DELETE RESTRICT
);

CREATE TRIGGER trg_holds_updated_at
BEFORE UPDATE ON holds
FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =========================================================
-- REVIEWS
-- =========================================================
CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL,
  google_sub VARCHAR(255) NOT NULL,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  content VARCHAR(5000) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'PUBLISHED',
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now(),
  created_by_google_sub VARCHAR(255),
  updated_by_google_sub VARCHAR(255),
  CONSTRAINT uq_reviews_book_member UNIQUE (book_id, google_sub),
  CONSTRAINT fk_reviews_book
    FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE CASCADE,
  CONSTRAINT fk_reviews_member
    FOREIGN KEY (google_sub) REFERENCES member_profiles (google_sub) ON DELETE RESTRICT
);

CREATE TRIGGER trg_reviews_updated_at
BEFORE UPDATE ON reviews
FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =========================================================
-- READING LISTS
-- =========================================================
CREATE TABLE reading_lists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_google_sub VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now(),
  created_by_google_sub VARCHAR(255),
  updated_by_google_sub VARCHAR(255),
  CONSTRAINT fk_reading_lists_owner
    FOREIGN KEY (owner_google_sub) REFERENCES member_profiles (google_sub) ON DELETE RESTRICT
);

CREATE TRIGGER trg_reading_lists_updated_at
BEFORE UPDATE ON reading_lists
FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =========================================================
-- READING LIST BOOKS (join table with composite PK)
-- =========================================================
CREATE TABLE reading_list_books (
  reading_list_id UUID NOT NULL,
  book_id UUID NOT NULL,
  added_at TIMESTAMP NOT NULL DEFAULT now(),
  PRIMARY KEY (reading_list_id, book_id),
  CONSTRAINT fk_reading_list_books_list
    FOREIGN KEY (reading_list_id) REFERENCES reading_lists (id) ON DELETE CASCADE,
  CONSTRAINT fk_reading_list_books_book
    FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE CASCADE
);
