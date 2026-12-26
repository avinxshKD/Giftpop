import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { initialWrap, presentDetails, presents } from "../lib/gift";
import { makeId, requestId, unlockAt, validate, validateGift, validId } from "../lib/rules";
import { canReadGift, deliverRandom } from "../lib/delivery";

const draft = { ...initialWrap, to: "@Alex", from: "", private: false, present: "cat", note: "Happy New Year!" };

test("new trips go to Hawaii and previously sent trips still open as Bali", () => {
  assert.equal(presents.length, 9);
  assert.equal(validate({ ...draft, present: "hawaii" })?.present, "hawaii");
  assert.equal(validate({ ...draft, present: "bali" }), null);
  assert.equal(presentDetails("hawaii")?.[1], "Trip to Hawaii");
  assert.equal(presentDetails("bali")?.[1], "Trip to Bali");
});

test("a name identifies one pile regardless of case or the optional @", () => {
  const one = validate(draft);
  assert.equal(one?.to, "alex");
  assert.equal(one?.from, "");
  assert.deepEqual(validate({ ...draft, to: " alex " }), one);
  assert.equal(validate({ ...draft, from: "@Sam" })?.from, "sam");
});

test("only known options and bounded input make it to storage", () => {
  for (const change of [{ paper: "constructor" }, { pattern: null }, { bow: "missing" },
    { ribbon: "black" }, { note: "x".repeat(241) }, { present: "not real" }, { private: "false" },
    { to: "@" }, { from: "../" }, { to: "x".repeat(31) }]) {
    assert.equal(validate({ ...draft, ...change }), null);
  }
  assert.ok(validate({ ...draft, note: "x".repeat(240), to: "a".repeat(30) }));
});

test("unlock follows January 1 midnight from UTC+14 to UTC-12", () => {
  assert.equal(unlockAt(-840), Date.parse("2026-12-31T10:00:00Z"));
  assert.equal(unlockAt(-330), Date.parse("2026-12-31T18:30:00Z"));
  assert.equal(unlockAt(0), Date.parse("2027-01-01T00:00:00Z"));
  assert.equal(unlockAt(480), Date.parse("2027-01-01T08:00:00Z"));
  assert.equal(unlockAt(720), Date.parse("2027-01-01T12:00:00Z"));
  for (const offset of [-841, 721, NaN, .5]) assert.equal(unlockAt(offset), null);
});

test("new links have distinct URL-safe identifiers", () => {
  const ids = new Set(Array.from({ length: 500 }, makeId));
  assert.equal(ids.size, 500);
  for (const id of ids) assert.ok(validId(id));
  assert.equal(validId("alex"), false);
});

test("D1 migration counts only public gifts in each pile atomically", () => {
  const db = new DatabaseSync(":memory:");
  const sql = readFileSync("migrations/0001_gifts.sql", "utf8");
  db.exec(sql);
  db.exec(sql);
  const add = db.prepare(`INSERT INTO gifts(id,recipient,sender,private,pattern,paper,bow,ribbon,present,note,fortune)
    VALUES (?,?, '', ?, 'Stars','Oxblood','Classic','Champagne','cat','note','fortune')`);
  add.run("first", "alex", 0);
  add.run("second", "alex", 0);
  add.run("private", "alex", 1);
  add.run("example", "privateonly", 1);
  add.run("other", "sky", 0);
  assert.throws(() => add.run("first", "alex", 0));
  const counts = () => db.prepare("SELECT name,total FROM piles ORDER BY name").all().map(row => ({ ...row }));
  assert.deepEqual(counts(), [{ name: "alex", total: 2 }, { name: "sky", total: 1 }]);
  db.exec("DELETE FROM gifts WHERE recipient = 'alex'");
  assert.deepEqual(counts(), [{ name: "sky", total: 1 }]);
  db.close();
});

test("anonymous delivery accepts only gift contents, not sender or address fields", () => {
  const contents = { ...initialWrap, note: "Hi", present: "cat" };
  assert.deepEqual(validateGift(contents), contents);
  assert.deepEqual(validateGift({ ...contents, from: "Someone", to: "Alex", private: false }), contents);
  assert.equal(validateGift({ ...contents, note: "x".repeat(241) }), null);
  assert.equal(validateGift({ ...contents, present: "bad" }), null);
});

function deliveryFixture() {
  const db = new DatabaseSync(":memory:");
  for (const migration of ["0001_gifts", "0002_inboxes", "0003_inbox_recovery", "0004_waiting_gifts", "0005_delivery_order", "0006_gift_requests"]) {
    db.exec(readFileSync(`migrations/${migration}.sql`, "utf8"));
  }
  const add = db.prepare("INSERT INTO inboxes (key_hash, name, receiving_until, queue_key) VALUES (?, ?, unixepoch() + ?, ?)");
  const deliver = db.prepare(deliverRandom);
  const send = (id: string, key = "", marker = "guest", request: string | null = null) =>
    deliver.get(id, "Oxblood", "Stars", "Champagne", "Classic", "cat", "Hello", "Fortune", key, marker, request);
  const read = db.prepare(`SELECT id FROM gifts WHERE ${canReadGift} ORDER BY seq`);
  const ids = (key: string) => read.all(key).map(row => row.id);
  return { db, add, send, ids };
}

test("unmatched gifts stay private, skip their own sender and go to the next eligible inbox", () => {
  const { db, add, send, ids } = deliveryFixture();
  assert.equal(send("empty")?.recipient, "");
  add.run("self", "Me", 3600, "guest");
  add.run("expired", "Expired", -1, "expired");
  add.run("paused", "Paused", 0, "paused");
  assert.equal(send("alone", "self", "different")?.recipient, "");
  for (const key of ["self", "", "expired", "paused"]) assert.deepEqual(ids(key), []);
  add.run("other", "Alex", 3600, "other");
  assert.deepEqual(ids("other"), ["empty"]);
  assert.equal(send("sent", "self")?.recipient, "Alex");
  assert.deepEqual(ids("other"), ["empty", "sent"]);
  assert.deepEqual(ids("self"), []);
  assert.deepEqual(ids(""), []);
  assert.equal(db.prepare("SELECT * FROM piles").get(), undefined);
  const gift = db.prepare("SELECT recipient,sender,private,present,note,fortune,waiting_key FROM gifts WHERE id='empty'").get();
  assert.deepEqual({ ...gift }, { recipient: "Alex", sender: "", private: 1, present: "cat", note: "Hello", fortune: "Fortune", waiting_key: null });
  db.exec("UPDATE inboxes SET receiving_until = 0 WHERE key_hash = 'other'");
  assert.equal(send("after-pause", "self")?.recipient, "");
  assert.deepEqual(ids("other"), ["empty", "sent"]);
  db.close();
});

test("opt-in and resume each claim the oldest eligible gift once, not the sender’s own", () => {
  const { db, add, send, ids } = deliveryFixture();
  send("own", "", "origin");
  send("first", "", "other");
  send("second", "", "other");
  add.run("first-key", "Sky", 3600, "origin");
  assert.deepEqual(ids("first-key"), ["first"]);
  const set = db.prepare("UPDATE inboxes SET receiving_until = unixepoch() + ? WHERE key_hash = ?");
  set.run(3600, "first-key");
  assert.deepEqual(ids("first-key"), ["first"]);
  set.run(0, "first-key");
  db.exec("UPDATE inboxes SET key_hash='restored' WHERE key_hash='first-key'");
  set.run(3600, "restored");
  assert.deepEqual(ids("restored"), ["first", "second"]);
  add.run("other-key", "Sky", 3600, "other");
  assert.deepEqual(ids("other-key"), ["own"]);
  assert.deepEqual(ids("first-key"), []);
  assert.equal(db.prepare("SELECT * FROM gifts WHERE waiting_key IS NOT NULL").get(), undefined);
  db.close();
});

test("random delivery probes exact IDs and falls back when every probe misses", () => {
  const { db, add, send, ids } = deliveryFixture();
  add.run("owner", "Owner", 3600, "owner");
  add.run("gone", "Gone", 3600, "gone");
  add.run("inactive", "Inactive", -1, "inactive");
  add.run("four", "Four", 3600, "four");
  add.run("five", "Five", 3600, "five");
  db.exec("DELETE FROM inboxes WHERE key_hash = 'gone'");
  const draws = [0, 1, 2, 4];
  db.function("random", () => draws.shift() ?? 0);
  assert.equal(send("exact", "owner")?.recipient, "Five");
  assert.deepEqual(ids("five"), ["exact"]);
  db.exec("UPDATE inboxes SET receiving_until = 0 WHERE key_hash = 'five'");
  assert.equal(send("fallback", "owner")?.recipient, "Four");
  assert.deepEqual(ids("four"), ["fallback"]);
  assert.deepEqual(ids("owner"), []);
  db.close();
});

test("a resumed inbox sees its newly claimed gift before a full page of later sends", () => {
  const { db, add, send, ids } = deliveryFixture();
  send("first");
  send("waiting");
  send("later");
  add.run("owner", "Owner", 3600, "owner");
  for (let i = 0; i < 24; i++) send(`fresh-${i}`);
  db.exec("UPDATE inboxes SET receiving_until = 0");
  db.exec("UPDATE inboxes SET receiving_until = unixepoch() + 3600");
  assert.equal(ids("owner").at(-1), "waiting");
  assert.equal(db.prepare("SELECT id FROM gifts WHERE waiting_key IS NOT NULL ORDER BY seq LIMIT 1").get()?.id, "later");
  assert.equal(db.prepare("SELECT 1 FROM sqlite_schema WHERE name = 'most_gifted'").get(), undefined);
  db.close();
});

test("a retried random send keeps the first gift instead of delivering another", () => {
  const { db, add, send, ids } = deliveryFixture();
  assert.equal(send("queued", "", "guest", "retry-1")?.recipient, "");
  assert.equal(send("queued-again", "", "guest", "retry-1"), undefined);
  add.run("first", "Sky", 3600, "first");
  add.run("second", "Alex", 3600, "second");
  const sent = send("sent", "", "guest", "retry-2")?.recipient;
  assert.ok(sent === "Sky" || sent === "Alex");
  for (let i = 0; i < 5; i++) assert.equal(send(`sent-${i}`, "", "guest", "retry-2"), undefined);
  assert.deepEqual([...ids("first"), ...ids("second")].sort(), ["queued", "sent"]);
  assert.equal(send("without-id-1")?.recipient !== undefined, true);
  assert.equal(send("without-id-2")?.recipient !== undefined, true);
  assert.equal(db.prepare("SELECT count(*) AS n FROM gifts").get()?.n, 4);
  db.close();
});

test("request IDs must be lowercase UUIDs", () => {
  assert.equal(requestId("0f8fad5b-d9cb-469f-a165-70867728950e"), "0f8fad5b-d9cb-469f-a165-70867728950e");
  for (const value of [null, 1, "", "abc", "0F8FAD5B-D9CB-469F-A165-70867728950E", "0f8fad5b-d9cb-469f-a165-70867728950e'"]) {
    assert.equal(requestId(value), null);
  }
});
