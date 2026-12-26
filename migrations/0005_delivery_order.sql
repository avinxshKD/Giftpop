DROP INDEX IF EXISTS most_gifted;

-- A waiting row has no visible cursor yet. Give it the next inbox position
-- at delivery without changing its gift ID, creation time or the remaining FIFO.
DROP TRIGGER deliver_on_opt_in;
DROP TRIGGER deliver_on_resume;

CREATE TRIGGER deliver_newest_on_opt_in AFTER INSERT ON inboxes
WHEN NEW.receiving_until > unixepoch()
BEGIN
  UPDATE gifts SET recipient = NEW.name, inbox_id = NEW.id, waiting_key = NULL,
                   seq = (SELECT max(seq) + 1 FROM gifts)
  WHERE seq = (
    SELECT seq FROM gifts
    WHERE waiting_key IS NOT NULL AND waiting_key <> NEW.queue_key
    ORDER BY seq LIMIT 1
  );
END;

CREATE TRIGGER deliver_newest_on_resume AFTER UPDATE OF receiving_until ON inboxes
WHEN OLD.receiving_until <= unixepoch() AND NEW.receiving_until > unixepoch()
BEGIN
  UPDATE gifts SET recipient = NEW.name, inbox_id = NEW.id, waiting_key = NULL,
                   seq = (SELECT max(seq) + 1 FROM gifts)
  WHERE seq = (
    SELECT seq FROM gifts
    WHERE waiting_key IS NOT NULL AND waiting_key <> NEW.queue_key
    ORDER BY seq LIMIT 1
  );
END;
