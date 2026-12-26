CREATE TABLE IF NOT EXISTS gifts (
  seq INTEGER PRIMARY KEY,
  id TEXT NOT NULL UNIQUE,
  recipient TEXT NOT NULL,
  sender TEXT NOT NULL,
  private INTEGER NOT NULL CHECK (private IN (0, 1)),
  paper TEXT NOT NULL,
  pattern TEXT NOT NULL,
  ribbon TEXT NOT NULL,
  bow TEXT NOT NULL,
  present TEXT NOT NULL,
  note TEXT NOT NULL CHECK (length(note) <= 240),
  fortune TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS public_gifts ON gifts(recipient, seq DESC) WHERE private = 0;
CREATE TABLE IF NOT EXISTS piles (
  name TEXT PRIMARY KEY,
  total INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS most_gifted ON piles(total DESC, name);

CREATE TRIGGER IF NOT EXISTS add_to_pile AFTER INSERT ON gifts WHEN NEW.private = 0
BEGIN
  INSERT INTO piles(name, total) VALUES(NEW.recipient, 1)
  ON CONFLICT(name) DO UPDATE SET total = total + 1;
END;

CREATE TRIGGER IF NOT EXISTS remove_from_pile AFTER DELETE ON gifts WHEN OLD.private = 0
BEGIN
  UPDATE piles SET total = total - 1 WHERE name = OLD.recipient;
  DELETE FROM piles WHERE name = OLD.recipient AND total = 0;
END;
