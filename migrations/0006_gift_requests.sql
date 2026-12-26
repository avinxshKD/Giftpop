ALTER TABLE gifts ADD COLUMN request_key TEXT;
CREATE UNIQUE INDEX gift_requests ON gifts(request_key) WHERE request_key IS NOT NULL;
