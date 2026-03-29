-- Persist calculated overdue fine (cents) when a loan is returned late.
ALTER TABLE loan_records ADD COLUMN overdue_fine INTEGER NOT NULL DEFAULT 0;
