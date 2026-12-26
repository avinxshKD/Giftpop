CREATE TABLE inboxes (
  id INTEGER PRIMARY KEY,
  key_hash TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  receiving_until INTEGER NOT NULL
);
CREATE INDEX receiving_inboxes ON inboxes(receiving_until);
ALTER TABLE gifts ADD COLUMN inbox_id INTEGER REFERENCES inboxes(id);
CREATE INDEX received_gifts ON gifts(inbox_id, seq DESC) WHERE inbox_id IS NOT NULL;
