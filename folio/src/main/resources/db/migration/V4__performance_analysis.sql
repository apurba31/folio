-- Folio performance analysis queries — matches new JPA entity schema.

-- 1) Full-text book search
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT b.id, b.isbn13, b.title,
  ts_rank(
    to_tsvector('english', b.title || ' ' || COALESCE(b.description, '')),
    plainto_tsquery('english', 'myth memory city')
  ) AS rank
FROM books b
WHERE to_tsvector('english', b.title || ' ' || COALESCE(b.description, ''))
      @@ plainto_tsquery('english', 'myth memory city')
ORDER BY rank DESC, b.title
LIMIT 20;

-- 2) Available copies count per book
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT b.id, b.title,
  COUNT(*) FILTER (WHERE lc.status = 'AVAILABLE') AS available_copies,
  COUNT(*) AS total_copies
FROM books b
JOIN library_copies lc ON lc.book_id = b.id
GROUP BY b.id, b.title
ORDER BY b.title;

-- 3) All overdue loans
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT lr.id, lr.google_sub, lr.due_at, lr.loaned_at, lr.status
FROM loan_records lr
WHERE lr.returned_at IS NULL
  AND lr.due_at < now()
ORDER BY lr.due_at ASC;

-- 4) User active loans with book title
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT lr.id AS loan_id, b.title, lr.loaned_at, lr.due_at
FROM loan_records lr
JOIN library_copies lc ON lc.id = lr.copy_id
JOIN books b ON b.id = lc.book_id
WHERE lr.google_sub = 'google-sub-alice-000000000001'
  AND lr.returned_at IS NULL
ORDER BY lr.due_at ASC;

-- 5) Admin stats
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT
  active_loans.cnt AS active_loans_count,
  overdue.cnt AS overdue_count,
  active_members.cnt AS active_members_30d
FROM
  (SELECT COUNT(*) AS cnt FROM loan_records WHERE returned_at IS NULL) active_loans
CROSS JOIN
  (SELECT COUNT(*) AS cnt FROM loan_records WHERE returned_at IS NULL AND due_at < now()) overdue
CROSS JOIN
  (SELECT COUNT(*) AS cnt FROM member_profiles WHERE is_active = true AND last_seen_at >= now() - interval '30 days') active_members;
