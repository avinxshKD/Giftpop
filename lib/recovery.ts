const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function makeRecoveryCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  const code = Array.from(bytes, byte => alphabet[byte & 31]).join("");
  return code.match(/.{4}/g)!.join("-");
}

export function normalizeRecoveryCode(value: unknown) {
  if (typeof value !== "string" || value.length > 80 || !/^[a-z2-9\s-]+$/i.test(value)) return null;
  const code = value.replace(/[\s-]/g, "").toUpperCase();
  return code.length === 20 && [...code].every(char => alphabet.includes(char)) ? code : null;
}

export const setRecovery = `
  UPDATE inboxes SET recovery_hash = ?
  WHERE key_hash = ? AND (recovery_hash IS NOT NULL) = ?
  RETURNING id`;

// Consume the code and rotate browser access in the same write, even for concurrent restores.
export const redeemRecovery = `
  UPDATE inboxes SET key_hash = ?, recovery_hash = NULL
  WHERE recovery_hash = ?
  RETURNING id`;

// A guest who restores an inbox must still never receive the gifts they queued before.
export const adoptWaiting = `
  UPDATE gifts SET waiting_key = inbox.queue_key
  FROM (SELECT queue_key FROM inboxes WHERE key_hash = ?) AS inbox
  WHERE gifts.waiting_key = ?`;
