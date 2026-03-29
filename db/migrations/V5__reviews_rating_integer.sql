-- Hibernate maps Java `int` to JDBC INTEGER (int4). The initial schema used SMALLINT (int2),
-- which fails ddl-auto=validate. Widen the column to match the Review entity.
ALTER TABLE reviews
  ALTER COLUMN rating TYPE INTEGER
  USING rating::integer;
