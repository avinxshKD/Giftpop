ALTER TABLE gifts ADD COLUMN waiting_key TEXT;
ALTER TABLE inboxes ADD COLUMN queue_key TEXT;
UPDATE inboxes SET queue_key = lower(hex(randomblob(16)));
CREATE INDEX waiting_gifts ON gifts(seq) WHERE waiting_key IS NOT NULL;

CREATE TRIGGER deliver_on_opt_in AFTER INSERT ON inboxes
WHEN NEW.receiving_until > unixepoch()
BEGIN
  UPDATE gifts SET recipient = NEW.name, inbox_id = NEW.id, waiting_key = NULL
  WHERE seq = (
    SELECT seq FROM gifts
    WHERE waiting_key IS NOT NULL AND waiting_key <> NEW.queue_key
    ORDER BY seq LIMIT 1
  );
END;

CREATE TRIGGER deliver_on_resume AFTER UPDATE OF receiving_until ON inboxes
WHEN OLD.receiving_until <= unixepoch() AND NEW.receiving_until > unixepoch()
BEGIN
  UPDATE gifts SET recipient = NEW.name, inbox_id = NEW.id, waiting_key = NULL
  WHERE seq = (
    SELECT seq FROM gifts
    WHERE waiting_key IS NOT NULL AND waiting_key <> NEW.queue_key
    ORDER BY seq LIMIT 1
  );
END;
