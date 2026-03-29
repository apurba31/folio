-- Folio seed data — matches JPA entity schema exactly.

-- =========================================================
-- MEMBERS
-- =========================================================
INSERT INTO member_profiles (
  google_sub, email, display_name, role, membership_tier, last_seen_at, is_active
)
VALUES
  ('google-sub-alice-000000000001', 'alice@folio.example', 'Alice Hsu', 'ROLE_MEMBER', 'BASIC', now() - interval '2 hours', true),
  ('google-sub-bob-0000000000002', 'bob@folio.example', 'Bob Rivera', 'ROLE_LIBRARIAN', 'PREMIUM', now() - interval '20 minutes', true),
  ('google-sub-carol-000000000003', 'carol@folio.example', 'Carol Mensah', 'ROLE_ADMIN', 'STAFF', now() - interval '1 day', true)
ON CONFLICT (google_sub) DO UPDATE
SET email = EXCLUDED.email, display_name = EXCLUDED.display_name,
    role = EXCLUDED.role, membership_tier = EXCLUDED.membership_tier,
    last_seen_at = EXCLUDED.last_seen_at, is_active = EXCLUDED.is_active;

-- =========================================================
-- PUBLISHERS
-- =========================================================
INSERT INTO publishers (name)
VALUES
  ('New York Review Books Classics'),
  ('Penguin Modern Classics'),
  ('Princeton University Press'),
  ('New Directions'),
  ('University of Chicago Press')
ON CONFLICT (name) DO NOTHING;

-- =========================================================
-- AUTHORS
-- =========================================================
INSERT INTO authors (name, bio)
VALUES
  ('Marcus Aurelius', 'Roman emperor and Stoic philosopher whose private reflections became a classic of practical ethics.'),
  ('Epictetus', 'Former slave turned Stoic teacher, known for concise guidance on agency and discipline.'),
  ('Jorge Luis Borges', 'Argentine writer of metaphysical stories, mirrors, labyrinths, and infinite libraries.'),
  ('Italo Calvino', 'Italian novelist and fabulist of combinatorics, cities, myths, and playful structures.'),
  ('Fernando Pessoa', 'Portuguese modernist poet and prose writer who wrote across heteronyms and inner voices.'),
  ('Douglas Hofstadter', 'Cognitive scientist and essayist on recursion, meaning, and minds.'),
  ('Hermann Hesse', 'German-Swiss novelist of intellectual and spiritual formation.'),
  ('Rainer Maria Rilke', 'Austrian poet of inwardness, attention, and transformation.'),
  ('Pablo Neruda', 'Chilean poet whose work spans lyric intimacy and historical witness.'),
  ('Joseph Campbell', 'Comparative mythologist known for cross-cultural narrative archetypes.');

-- =========================================================
-- GENRES
-- =========================================================
INSERT INTO genres (name)
VALUES
  ('Ancient Philosophy'),
  ('Literary Fiction'),
  ('History of Science'),
  ('Poetry'),
  ('Mythology')
ON CONFLICT (name) DO NOTHING;

-- =========================================================
-- BOOKS (20 curated titles)
-- =========================================================
INSERT INTO books (isbn13, title, description, published_date, format, cover_object_key, publisher_id)
SELECT b.isbn13, b.title, b.description, b.published_date, b.format, b.cover_object_key, p.id
FROM (
  VALUES
    ('9780679642601', 'Meditations', 'Stoic reflections on duty, attention, mortality, and service.', '2002-01-01'::date, 'PAPERBACK', 'covers/meditations/main.jpg', 'Penguin Modern Classics'),
    ('9780140449464', 'Discourses and Selected Writings', 'Practical Stoic lectures on what lies within and outside our control.', '2008-01-01'::date, 'PAPERBACK', 'covers/discourses/main.jpg', 'Penguin Modern Classics'),
    ('9780140449457', 'Enchiridion', 'Compact manual of discipline and interior freedom in difficult circumstances.', '2004-01-01'::date, 'PAPERBACK', 'covers/enchiridion/main.jpg', 'Penguin Modern Classics'),
    ('9780811216999', 'Labyrinths', 'Stories and essays where metaphysics meets detective form and paradox.', '2007-01-01'::date, 'PAPERBACK', 'covers/labyrinths/main.jpg', 'New Directions'),
    ('9780142437896', 'The Aleph and Other Stories', 'Short fiction that bends scale, memory, and textual reality.', '2004-01-01'::date, 'PAPERBACK', 'covers/aleph/main.jpg', 'Penguin Modern Classics'),
    ('9780156453806', 'Invisible Cities', 'A sequence of imagined cities as meditations on memory and desire.', '1978-01-01'::date, 'PAPERBACK', 'covers/invisible-cities/main.jpg', 'New York Review Books Classics'),
    ('9780156439619', 'If on a winter''s night a traveler', 'A novel about reading itself, framed as interrupted beginnings.', '1981-01-01'::date, 'PAPERBACK', 'covers/winters-night/main.jpg', 'New York Review Books Classics'),
    ('9780811226936', 'The Book of Disquiet', 'Fragmentary interior prose of melancholy, imagination, and urban solitude.', '2017-01-01'::date, 'PAPERBACK', 'covers/disquiet/main.jpg', 'New Directions'),
    ('9780465026562', 'Godel, Escher, Bach', 'Interleaved dialogues and essays on recursion, symbols, and consciousness.', '1999-01-01'::date, 'HARDCOVER', 'covers/geb/main.jpg', 'Princeton University Press'),
    ('9780465030798', 'I Am a Strange Loop', 'A personal and technical exploration of self-reference and the sense of "I".', '2008-01-01'::date, 'PAPERBACK', 'covers/strange-loop/main.jpg', 'Princeton University Press'),
    ('9780312278492', 'The Glass Bead Game', 'A fictional scholarly order stages a game that unifies human knowledge.', '1990-01-01'::date, 'PAPERBACK', 'covers/glass-bead-game/main.jpg', 'New York Review Books Classics'),
    ('9780811218566', 'Steppenwolf', 'A study in divided selfhood, modern alienation, and spiritual risk.', '1999-01-01'::date, 'PAPERBACK', 'covers/steppenwolf/main.jpg', 'New Directions'),
    ('9780679722013', 'Letters to a Young Poet', 'Ten letters on vocation, solitude, patience, and artistic becoming.', '1986-01-01'::date, 'PAPERBACK', 'covers/letters-young-poet/main.jpg', 'New York Review Books Classics'),
    ('9780393345085', 'Duino Elegies', 'A late style of lyric intensity confronting terror, beauty, and praise.', '2009-01-01'::date, 'PAPERBACK', 'covers/duino-elegies/main.jpg', 'New Directions'),
    ('9780142437704', 'Twenty Love Poems and a Song of Despair', 'Early poems balancing sensuality, loss, and stark natural imagery.', '2004-01-01'::date, 'PAPERBACK', 'covers/neruda-twenty/main.jpg', 'Penguin Modern Classics'),
    ('9780811217293', 'Residence on Earth', 'Dense, surreal poems of estrangement from ordinary civic life.', '2004-01-01'::date, 'PAPERBACK', 'covers/residence-on-earth/main.jpg', 'New Directions'),
    ('9781609387173', 'The Hero with a Thousand Faces', 'Comparative study of mythic narrative patterns and transformation arcs.', '2008-01-01'::date, 'PAPERBACK', 'covers/hero-thousand-faces/main.jpg', 'University of Chicago Press'),
    ('9780140195538', 'The Masks of God: Primitive Mythology', 'Survey of early myth systems and ritual imagination across cultures.', '1991-01-01'::date, 'PAPERBACK', 'covers/masks-primitive/main.jpg', 'Penguin Modern Classics'),
    ('9780691017777', 'The Masks of God: Oriental Mythology', 'Cross-cultural reading of South and East Asian mythic traditions.', '1991-01-01'::date, 'PAPERBACK', 'covers/masks-oriental/main.jpg', 'Princeton University Press'),
    ('9780156453813', 'Italian Folktales', 'A literary retelling of oral folk narratives from across Italy.', '1993-01-01'::date, 'PAPERBACK', 'covers/italian-folktales/main.jpg', 'New York Review Books Classics')
) AS b(isbn13, title, description, published_date, format, cover_object_key, publisher_name)
JOIN publishers p ON p.name = b.publisher_name
ON CONFLICT (isbn13) DO NOTHING;

-- =========================================================
-- BOOK <-> AUTHOR MAPPING
-- =========================================================
WITH ba(isbn13, author_name) AS (
  VALUES
    ('9780679642601', 'Marcus Aurelius'),
    ('9780140449464', 'Epictetus'),
    ('9780140449457', 'Epictetus'),
    ('9780811216999', 'Jorge Luis Borges'),
    ('9780142437896', 'Jorge Luis Borges'),
    ('9780156453806', 'Italo Calvino'),
    ('9780156439619', 'Italo Calvino'),
    ('9780811226936', 'Fernando Pessoa'),
    ('9780465026562', 'Douglas Hofstadter'),
    ('9780465030798', 'Douglas Hofstadter'),
    ('9780312278492', 'Hermann Hesse'),
    ('9780811218566', 'Hermann Hesse'),
    ('9780679722013', 'Rainer Maria Rilke'),
    ('9780393345085', 'Rainer Maria Rilke'),
    ('9780142437704', 'Pablo Neruda'),
    ('9780811217293', 'Pablo Neruda'),
    ('9781609387173', 'Joseph Campbell'),
    ('9780140195538', 'Joseph Campbell'),
    ('9780691017777', 'Joseph Campbell'),
    ('9780156453813', 'Italo Calvino')
)
INSERT INTO book_authors (book_id, author_id)
SELECT b.id, a.id
FROM ba
JOIN books b ON b.isbn13 = ba.isbn13
JOIN authors a ON a.name = ba.author_name
ON CONFLICT (book_id, author_id) DO NOTHING;

-- =========================================================
-- BOOK <-> GENRE MAPPING
-- =========================================================
WITH bg(isbn13, genre_name) AS (
  VALUES
    ('9780679642601', 'Ancient Philosophy'),
    ('9780140449464', 'Ancient Philosophy'),
    ('9780140449457', 'Ancient Philosophy'),
    ('9780811216999', 'Literary Fiction'),
    ('9780142437896', 'Literary Fiction'),
    ('9780156453806', 'Literary Fiction'),
    ('9780156439619', 'Literary Fiction'),
    ('9780811226936', 'Literary Fiction'),
    ('9780312278492', 'Literary Fiction'),
    ('9780465026562', 'History of Science'),
    ('9780465030798', 'History of Science'),
    ('9780312278492', 'History of Science'),
    ('9780679722013', 'Poetry'),
    ('9780393345085', 'Poetry'),
    ('9780142437704', 'Poetry'),
    ('9780811217293', 'Poetry'),
    ('9781609387173', 'Mythology'),
    ('9780140195538', 'Mythology'),
    ('9780691017777', 'Mythology'),
    ('9780156453813', 'Mythology')
)
INSERT INTO book_genres (book_id, genre_id)
SELECT b.id, g.id
FROM bg
JOIN books b ON b.isbn13 = bg.isbn13
JOIN genres g ON g.name = bg.genre_name
ON CONFLICT (book_id, genre_id) DO NOTHING;

-- =========================================================
-- LIBRARY COPIES (40 copies across 20 books)
-- =========================================================
DO $$
DECLARE
  rec RECORD;
  i INT;
  total INT;
  barcode_val VARCHAR;
BEGIN
  FOR rec IN
    SELECT b.id AS book_id, b.isbn13,
      CASE
        WHEN b.isbn13 IN ('9780679642601','9780156453806','9780811226936','9780465026562','9780142437704','9781609387173') THEN 3
        WHEN b.isbn13 IN ('9780140449464','9780811216999','9780142437896','9780156439619','9780312278492','9780679722013','9780140195538','9780156453813') THEN 2
        ELSE 1
      END AS copies
    FROM books b
  LOOP
    FOR i IN 1..rec.copies LOOP
      barcode_val := 'FOLIO-' || UPPER(SUBSTRING(rec.isbn13 FROM 4 FOR 10)) || '-' || LPAD(i::text, 2, '0');
      INSERT INTO library_copies (book_id, barcode, status)
      VALUES (rec.book_id, barcode_val, 'AVAILABLE')
      ON CONFLICT (barcode) DO NOTHING;
    END LOOP;
  END LOOP;
END $$;

-- =========================================================
-- LOANS, HOLDS, READING LISTS, REVIEWS
-- =========================================================
DO $$
DECLARE
  alice_sub CONSTANT VARCHAR(255) := 'google-sub-alice-000000000001';
  bob_sub   CONSTANT VARCHAR(255) := 'google-sub-bob-0000000000002';
  carol_sub CONSTANT VARCHAR(255) := 'google-sub-carol-000000000003';

  b_meditations UUID;
  b_godel UUID;
  b_masks_oriental UUID;
  b_book_of_disquiet UUID;
  b_invisible_cities UUID;
  b_winter_night UUID;
  b_hero UUID;
  b_duino UUID;
  b_twenty_love UUID;
  b_italian_folktales UUID;
  b_aleph UUID;
  b_glass_bead UUID;
  b_letters UUID;

  c_meditations_1 UUID;
  c_godel_1 UUID;
  c_masks_oriental_1 UUID;

  rl_alice_stoic UUID := gen_random_uuid();
  rl_alice_poetry UUID := gen_random_uuid();
  rl_alice_myth UUID := gen_random_uuid();
  rl_bob_new_arrivals UUID := gen_random_uuid();
  rl_bob_teaching UUID := gen_random_uuid();
BEGIN
  SELECT id INTO STRICT b_meditations FROM books WHERE isbn13 = '9780679642601';
  SELECT id INTO STRICT b_godel FROM books WHERE isbn13 = '9780465026562';
  SELECT id INTO STRICT b_masks_oriental FROM books WHERE isbn13 = '9780691017777';
  SELECT id INTO STRICT b_book_of_disquiet FROM books WHERE isbn13 = '9780811226936';
  SELECT id INTO STRICT b_invisible_cities FROM books WHERE isbn13 = '9780156453806';
  SELECT id INTO STRICT b_winter_night FROM books WHERE isbn13 = '9780156439619';
  SELECT id INTO STRICT b_hero FROM books WHERE isbn13 = '9781609387173';
  SELECT id INTO STRICT b_duino FROM books WHERE isbn13 = '9780393345085';
  SELECT id INTO STRICT b_twenty_love FROM books WHERE isbn13 = '9780142437704';
  SELECT id INTO STRICT b_italian_folktales FROM books WHERE isbn13 = '9780156453813';
  SELECT id INTO STRICT b_aleph FROM books WHERE isbn13 = '9780142437896';
  SELECT id INTO STRICT b_glass_bead FROM books WHERE isbn13 = '9780312278492';
  SELECT id INTO STRICT b_letters FROM books WHERE isbn13 = '9780679722013';

  -- Get first copy barcode for loan targets
  SELECT id INTO STRICT c_meditations_1 FROM library_copies WHERE book_id = b_meditations LIMIT 1;
  SELECT id INTO STRICT c_godel_1 FROM library_copies WHERE book_id = b_godel LIMIT 1;
  SELECT id INTO STRICT c_masks_oriental_1 FROM library_copies WHERE book_id = b_masks_oriental LIMIT 1;

  -- 3 active loans
  INSERT INTO loan_records (copy_id, google_sub, loaned_at, due_at, returned_at, status)
  VALUES
    (c_meditations_1, alice_sub, now() - interval '3 days', now() + interval '11 days', NULL, 'ACTIVE'),
    (c_godel_1, alice_sub, now() - interval '1 day', now() + interval '13 days', NULL, 'ACTIVE'),
    (c_masks_oriental_1, bob_sub, now() - interval '21 days', now() - interval '7 days', NULL, 'OVERDUE')
  ON CONFLICT DO NOTHING;

  -- Mark loaned copies as ON_LOAN
  UPDATE library_copies SET status = 'ON_LOAN' WHERE id IN (c_meditations_1, c_godel_1, c_masks_oriental_1);

  -- 2 active holds
  INSERT INTO holds (book_id, google_sub, expires_at, status)
  VALUES
    (b_masks_oriental, alice_sub, now() + interval '3 days', 'ACTIVE'),
    (b_book_of_disquiet, bob_sub, now() + interval '3 days', 'ACTIVE')
  ON CONFLICT DO NOTHING;

  -- 5 reading lists
  INSERT INTO reading_lists (id, owner_google_sub, name)
  VALUES
    (rl_alice_stoic, alice_sub, 'Stoic Mornings'),
    (rl_alice_poetry, alice_sub, 'Poems for Difficult Weeks'),
    (rl_alice_myth, alice_sub, 'Myth and Pattern'),
    (rl_bob_new_arrivals, bob_sub, 'Desk Picks: New Shelves'),
    (rl_bob_teaching, bob_sub, 'Seminar Backbone')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO reading_list_books (reading_list_id, book_id, added_at)
  VALUES
    (rl_alice_stoic, b_meditations, now() - interval '29 days'),
    (rl_alice_stoic, b_letters, now() - interval '28 days'),
    (rl_alice_stoic, b_book_of_disquiet, now() - interval '27 days'),
    (rl_alice_poetry, b_duino, now() - interval '23 days'),
    (rl_alice_poetry, b_twenty_love, now() - interval '22 days'),
    (rl_alice_poetry, b_letters, now() - interval '21 days'),
    (rl_alice_myth, b_hero, now() - interval '17 days'),
    (rl_alice_myth, b_masks_oriental, now() - interval '16 days'),
    (rl_alice_myth, b_italian_folktales, now() - interval '15 days'),
    (rl_bob_new_arrivals, b_winter_night, now() - interval '26 days'),
    (rl_bob_new_arrivals, b_aleph, now() - interval '25 days'),
    (rl_bob_new_arrivals, b_invisible_cities, now() - interval '24 days'),
    (rl_bob_teaching, b_godel, now() - interval '19 days'),
    (rl_bob_teaching, b_glass_bead, now() - interval '18 days'),
    (rl_bob_teaching, b_hero, now() - interval '17 days')
  ON CONFLICT (reading_list_id, book_id) DO NOTHING;

  -- 10 reviews
  INSERT INTO reviews (book_id, google_sub, rating, content, status)
  VALUES
    (b_meditations, alice_sub, 5, 'I expected a monument and got a working notebook. The short entries are easier to live with than to quote.', 'PUBLISHED'),
    (b_godel, alice_sub, 5, 'This is the rare giant book that rewards slow reading. The dialogues are playful, but the central argument is rigorous.', 'PUBLISHED'),
    (b_invisible_cities, alice_sub, 4, 'Each city is brief, but the cumulative effect is strangely emotional. It changes how you travel.', 'PUBLISHED'),
    (b_book_of_disquiet, alice_sub, 4, 'Best read in fragments rather than marathons. Some pages feel like private weather reports from a mind observing itself.', 'PUBLISHED'),
    (b_winter_night, bob_sub, 5, 'As a librarian, this novel feels like a prank written with affection for readers. The interruptions are the point.', 'PUBLISHED'),
    (b_hero, bob_sub, 4, 'Campbell can overgeneralize, but the comparative frame is still useful when read critically.', 'PUBLISHED'),
    (b_duino, bob_sub, 5, 'Difficult, luminous, and worth the effort. Reading aloud helped more than any commentary.', 'PUBLISHED'),
    (b_glass_bead, carol_sub, 4, 'Hesse asks whether synthesis can become an escape from responsibility. The institutional world-building is sharp.', 'PUBLISHED'),
    (b_masks_oriental, carol_sub, 3, 'Ambitious scope and energetic pattern-finding, but the framing shows its era. Useful with careful context.', 'PUBLISHED'),
    (b_aleph, carol_sub, 5, 'Every story here feels precise and bottomless. Borges can be cool on the surface, but the emotional charge sneaks up.', 'PUBLISHED')
  ON CONFLICT (book_id, google_sub) DO NOTHING;
END $$;
