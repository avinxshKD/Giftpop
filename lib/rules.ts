import { bows, handle, papers, patterns, presents, ribbons, validName, type Draft, type GiftBody } from "./gift";

export function validateGift(input: unknown): GiftBody | null {
  if (!input || typeof input !== "object") return null;
  const { note, present, paper, ribbon, pattern, bow } = input as GiftBody;
  if (typeof note !== "string" || note.length > 240 || typeof paper !== "string" || typeof ribbon !== "string" ||
      !Object.hasOwn(papers, paper) || !Object.hasOwn(ribbons, ribbon) ||
      !patterns.includes(pattern) || !bows.includes(bow) || !presents.some(([id]) => id === present)) return null;
  return { note: note.trim(), present, paper, ribbon, pattern, bow };
}

export function validate(input: unknown): Draft | null {
  const gift = validateGift(input);
  if (!gift) return null;
  const { to, from, private: hidden } = input as Draft;
  if (typeof to !== "string" || typeof from !== "string" || typeof hidden !== "boolean" ||
      !validName(handle(to)) || (from.trim() && !validName(handle(from)))) return null;
  return { ...gift, to: handle(to), from: handle(from), private: hidden };
}

export function unlockAt(offset: number) {
  if (!Number.isInteger(offset) || offset < -840 || offset > 720) return null;
  return Date.UTC(2027, 0, 1) + offset * 60_000;
}

export function makeId() {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), b => alphabet[b & 63]).join("");
}

export const validId = (id: string) => /^[a-zA-Z0-9_-]{16}$/.test(id);

export const requestId = (value: unknown) =>
  typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value) ? value : null;
