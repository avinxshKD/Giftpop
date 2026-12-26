import "server-only";
import { cache } from "react";
import type { DatabaseSync } from "node:sqlite";
import type { D1Database } from "@cloudflare/workers-types";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { pick, type Draft, type GiftBody, type Inside, type Parcel, type Wrap } from "./gift";
import { canReadGift, deliverRandom } from "./delivery";
import { inboxKey, queueMarker } from "./inbox";
import { makeId, validId } from "./rules";
import { fortunes } from "./fortunes";
import { adoptWaiting, redeemRecovery, setRecovery } from "./recovery";

declare global {
  interface CloudflareEnv { GIFTS: D1Database }
}

let local: DatabaseSync;
type Param = string | number | null;

function sqlite() {
  if (!local) {
    // The Workers bundle must not import Node's SQLite driver.
    const { DatabaseSync } = process.getBuiltinModule("node:sqlite");
    local = new DatabaseSync(".giftpop.sqlite");
    local.exec("PRAGMA busy_timeout = 3000");
    if (!local.prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'gifts'").get()) {
      local.exec(process.getBuiltinModule("node:fs").readFileSync("migrations/0001_gifts.sql", "utf8"));
    }
    if (!local.prepare("SELECT 1 FROM pragma_table_info('gifts') WHERE name = 'inbox_id'").get()) {
      local.exec(process.getBuiltinModule("node:fs").readFileSync("migrations/0002_inboxes.sql", "utf8"));
    }
    if (!local.prepare("SELECT 1 FROM pragma_table_info('inboxes') WHERE name = 'recovery_hash'").get()) {
      local.exec(process.getBuiltinModule("node:fs").readFileSync("migrations/0003_inbox_recovery.sql", "utf8"));
    }
    if (!local.prepare("SELECT 1 FROM pragma_table_info('gifts') WHERE name = 'waiting_key'").get()) {
      local.exec(process.getBuiltinModule("node:fs").readFileSync("migrations/0004_waiting_gifts.sql", "utf8"));
    }
    if (!local.prepare("SELECT 1 FROM sqlite_schema WHERE type = 'trigger' AND name = 'deliver_newest_on_resume'").get()) {
      const sql = process.getBuiltinModule("node:fs").readFileSync("migrations/0005_delivery_order.sql", "utf8");
      local.exec(`BEGIN IMMEDIATE; ${sql} COMMIT;`);
    }
    if (!local.prepare("SELECT 1 FROM pragma_table_info('gifts') WHERE name = 'request_key'").get()) {
      const sql = process.getBuiltinModule("node:fs").readFileSync("migrations/0006_gift_requests.sql", "utf8");
      local.exec(`BEGIN IMMEDIATE; ${sql} COMMIT;`);
    }
  }
  return local;
}

async function query<T>(sql: string, ...params: Param[]): Promise<T[]> {
  if (process.env.GIFT_STORAGE === "d1") {
    const statement = getCloudflareContext().env.GIFTS.prepare(sql);
    return (await (params.length ? statement.bind(...params) : statement).all<T>()).results;
  }
  return sqlite().prepare(sql).all(...params) as T[];
}

async function transaction(...statements: [string, ...Param[]][]): Promise<unknown[][]> {
  if (process.env.GIFT_STORAGE === "d1") {
    const db = getCloudflareContext().env.GIFTS;
    const results = await db.batch(statements.map(([sql, ...params]) => db.prepare(sql).bind(...params)));
    return results.map(result => result.results);
  }
  const db = sqlite();
  db.exec("BEGIN IMMEDIATE");
  try {
    const results = statements.map(([sql, ...params]) => db.prepare(sql).all(...params));
    db.exec("COMMIT");
    return results;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export async function createGift(gift: Draft, request: string | null) {
  const [created] = await query<{ id: string }>(
    `INSERT INTO gifts (id,recipient,sender,private,paper,pattern,ribbon,bow,present,note,fortune,request_key)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT (request_key) WHERE request_key IS NOT NULL DO NOTHING RETURNING id`,
    makeId(), gift.to, gift.from, Number(gift.private), gift.paper, gift.pattern, gift.ribbon, gift.bow,
    gift.present, gift.note, pick(fortunes), request);
  return created?.id ?? (await query<{ id: string }>("SELECT id FROM gifts WHERE request_key = ?", request))[0].id;
}

type Delivery = { recipient: string; waiting_key: string | null };

export async function sendRandom(gift: GiftBody, request: string | null, secure: boolean) {
  const [key, marker] = await Promise.all([inboxKey(), queueMarker(request)]);
  const [sent] = await query<Delivery>(
    deliverRandom, makeId(), gift.paper, gift.pattern, gift.ribbon, gift.bow,
    gift.present, gift.note, pick(fortunes), key, marker.hash, request);
  const match = sent ?? (await query<Delivery>(
    "SELECT recipient, waiting_key FROM gifts WHERE request_key = ?", request))[0];
  if (match.waiting_key === marker.hash) marker.remember(secure);
  return match.recipient;
}

export async function hasInbox(key: string) {
  return !!key && (await query("SELECT 1 FROM inboxes WHERE key_hash = ?", key)).length === 1;
}

export async function updateRecovery(key: string, hash: string | null, replacing: boolean) {
  return (await query(setRecovery, hash, key, Number(replacing))).length === 1;
}

export async function restoreInbox(hash: string, newKey: string, marker: string | null) {
  const [restored] = await transaction([redeemRecovery, newKey, hash],
    ...(marker ? [[adoptWaiting, newKey, marker] as [string, ...Param[]]] : []));
  return restored.length === 1;
}

const month = 30 * 86400;

export async function createInbox(key: string, name: string) {
  const marker = await queueMarker();
  await query("INSERT INTO inboxes (key_hash, name, receiving_until, queue_key) VALUES (?, ?, unixepoch() + ?, ?)",
    key, name, month, marker.hash);
}

export async function setReceiving(key: string, active: boolean) {
  return !!key && (await query("UPDATE inboxes SET receiving_until = unixepoch() + ? WHERE key_hash = ? RETURNING id",
    active ? month : 0, key)).length === 1;
}

const pageSize = 24;
type GiftRow = (Wrap & { id: string; seq: number }) | { id: null };

function giftPage(rows: GiftRow[]) {
  // A LEFT JOIN keeps the parent row even when this page has no gifts.
  const gifts = rows.filter(row => row.id !== null);
  return { gifts: gifts.slice(0, pageSize), next: gifts.length > pageSize ? gifts[pageSize - 1].seq : null };
}

export async function received(key: string, before: number) {
  if (!key) return null;
  const rows = await query<GiftRow & { name: string; active: number; hasRecovery: number }>(
    `SELECT i.name, i.receiving_until > unixepoch() AS active, i.recovery_hash IS NOT NULL AS hasRecovery,
            g.seq, g.id, g.paper, g.pattern, g.ribbon, g.bow
     FROM inboxes i LEFT JOIN gifts g ON g.inbox_id = i.id AND g.seq < ?
     WHERE i.key_hash = ? ORDER BY g.seq DESC LIMIT ?`, before, key, pageSize + 1);
  if (!rows.length) return null;
  const { name, active, hasRecovery } = rows[0];
  return { name, settings: { active: Boolean(active), hasRecovery: Boolean(hasRecovery) }, ...giftPage(rows) };
}

export const parcel = cache(async (id: string) => {
  if (!validId(id)) return null;
  const [row] = await query<Omit<Parcel, "private" | "inbox"> & { private: number; inbox: number }>(
    `SELECT id,recipient AS "to",private,paper,pattern,ribbon,bow,inbox_id IS NOT NULL AS inbox
     FROM gifts WHERE id = ? AND (${canReadGift})`, id, await inboxKey());
  return row ? { ...row, private: Boolean(row.private), inbox: Boolean(row.inbox) } : null;
});

export async function contents(id: string) {
  const [inside] = await query<Inside>(`SELECT sender AS "from",present,note,fortune FROM gifts
    WHERE id = ? AND (${canReadGift})`, id, await inboxKey());
  return inside;
}

export async function pile(name: string, before: number) {
  const rows = await query<GiftRow & { total: number }>(
    `SELECT p.total, g.seq, g.id, g.paper, g.pattern, g.ribbon, g.bow
     FROM piles p LEFT JOIN gifts g ON g.recipient = p.name AND g.private = 0 AND g.seq < ?
     WHERE p.name = ? ORDER BY g.seq DESC LIMIT ?`, before, name, pageSize + 1);
  return { total: rows[0]?.total ?? 0, ...giftPage(rows) };
}

