-- Catalog API extensions: structured authors, genre slugs, publisher country,
-- optional book metadata, and full-text search support for titles + descriptions.

-- =========================================================
-- AUTHORS: split legacy single "name" into first/last + optional birth year
-- =========================================================
ALTER TABLE authors ADD COLUMN first_name VARCHAR(255);
ALTER TABLE authors ADD COLUMN last_name VARCHAR(255);
ALTER TABLE authors ADD COLUMN birth_year INTEGER;

UPDATE authors SET
  first_name = CASE WHEN strpos(name, ' ') > 0 THEN split_part(name, ' ', 1) ELSE '' END,
  last_name = CASE
    WHEN strpos(name, ' ') > 0 THEN trim(substring(name from strpos(name, ' ') + 1))
    ELSE name
  END;

ALTER TABLE authors ALTER COLUMN last_name SET NOT NULL;
ALTER TABLE authors DROP COLUMN name;

-- =========================================================
-- GENRES: URL-safe slug (unique)
-- =========================================================
ALTER TABLE genres ADD COLUMN slug VARCHAR(120);

UPDATE genres SET slug = lower(regexp_replace(trim(name), '[^a-zA-Z0-9]+', '-', 'g'));
UPDATE genres SET slug = trim(both '-' from slug) WHERE slug IS NOT NULL;

ALTER TABLE genres ALTER COLUMN slug SET NOT NULL;
CREATE UNIQUE INDEX uq_genres_slug ON genres (slug);

-- =========================================================
-- PUBLISHERS: optional country (ISO-style free text)
-- =========================================================
ALTER TABLE publishers ADD COLUMN country VARCHAR(100);

-- =========================================================
-- BOOKS: optional presentation fields
-- =========================================================
ALTER TABLE books ADD COLUMN subtitle VARCHAR(500);
ALTER TABLE books ADD COLUMN page_count INTEGER;
ALTER TABLE books ADD COLUMN language VARCHAR(16);

-- =========================================================
-- FULL-TEXT SEARCH (title + description)
-- =========================================================
CREATE INDEX idx_books_fts_gin ON books USING gin (
  (to_tsvector('english', title || ' ' || coalesce(description, '')))
);
