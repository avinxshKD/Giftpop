ALTER TABLE inboxes ADD COLUMN recovery_hash TEXT;
CREATE UNIQUE INDEX inbox_recovery ON inboxes(recovery_hash) WHERE recovery_hash IS NOT NULL;
