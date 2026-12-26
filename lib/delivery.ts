// Queue or deliver in one write so a concurrent opt-in can't miss a pending gift.
// Probe uniformly chosen rowids, never the next higher id (gaps would bias delivery).
// If the pool is sparse, fall back to a uniform draw from the active index.
export const deliverRandom = `
  INSERT INTO gifts(id, recipient, sender, private, paper, pattern, ribbon, bow, present, note, fortune, inbox_id, waiting_key, request_key)
  SELECT ?, COALESCE(target.name, ''), '', 1, ?, ?, ?, ?, ?, ?, ?, target.id,
         CASE WHEN target.id IS NULL THEN COALESCE(owner.queue_key, visitor.marker) END, visitor.request
  FROM (SELECT ? AS browser_key, ? AS marker, ? AS request) AS visitor
  LEFT JOIN inboxes AS owner ON owner.key_hash = visitor.browser_key
  LEFT JOIN inboxes AS target ON target.id = COALESCE(
    (
      WITH RECURSIVE attempts(n) AS (
        SELECT 1 WHERE EXISTS (
          SELECT 1 FROM inboxes WHERE receiving_until > unixepoch() AND id IS NOT owner.id
        )
        UNION ALL SELECT n + 1 FROM attempts WHERE n < 128
      )
      SELECT candidate.id FROM attempts CROSS JOIN inboxes AS candidate
      WHERE candidate.id = 1 + abs(random() % (SELECT max(id) FROM inboxes))
        AND candidate.receiving_until > unixepoch() AND candidate.id IS NOT owner.id
      LIMIT 1
    ),
    (SELECT id FROM inboxes WHERE receiving_until > unixepoch() AND id IS NOT owner.id
     ORDER BY random() LIMIT 1)
  )
  WHERE true
  ON CONFLICT (request_key) WHERE request_key IS NOT NULL DO NOTHING
  RETURNING recipient, waiting_key`;

export const canReadGift = `waiting_key IS NULL AND
  (inbox_id IS NULL OR inbox_id = (SELECT id FROM inboxes WHERE key_hash = ?))`;
