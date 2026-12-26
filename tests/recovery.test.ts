import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { canReadGift, deliverRandom } from "../lib/delivery";
import { adoptWaiting, makeRecoveryCode, normalizeRecoveryCode, redeemRecovery, setRecovery } from "../lib/recovery";

test("recovery codes use unambiguous characters and accept pasted or typed groups", () => {
  const codes = new Set(Array.from({ length: 100 }, makeRecoveryCode));
  assert.equal(codes.size, 100);
  for (const code of codes) {
    assert.ok(/^[A-HJ-NP-Z2-9]{4}(-[A-HJ-NP-Z2-9]{4}){4}$/.test(code));
    const compact = code.replaceAll("-", "");
    assert.ok(normalizeRecoveryCode(code) === compact);
    assert.ok(normalizeRecoveryCode(`  ${code.toLowerCase().replaceAll("-", " ")}\n`) === compact);
    assert.ok(normalizeRecoveryCode(compact) === compact);
  }
  for (const input of [null, 12, {}, "", "ABCD-EFGH", "0".repeat(20), "O".repeat(20), "Z".repeat(21)]) {
    assert.equal(normalizeRecoveryCode(input), null);
  }
});

test("recovery upgrades existing inboxes and moves private gifts without resuming a paused inbox", () => {
  const db = new DatabaseSync(":memory:");
  const migrate = (file: string) => db.exec(readFileSync(`migrations/${file}.sql`, "utf8"));
  migrate("0001_gifts");
  migrate("0002_inboxes");
  db.exec("INSERT INTO inboxes(key_hash, name, receiving_until) VALUES ('old', 'Sky', unixepoch() + 3600)");
  db.prepare("INSERT INTO gifts (id,recipient,sender,private,paper,pattern,ribbon,bow,present,note,fortune,inbox_id) VALUES ('gift','Sky','',1,'Ink','Dots','Pine','Knot','cat','Hello','Fortune',1)").run();
  db.exec("UPDATE inboxes SET receiving_until = 0");
  migrate("0003_inbox_recovery");
  migrate("0004_waiting_gifts");
  migrate("0005_delivery_order");
  migrate("0006_gift_requests");
  db.exec("INSERT INTO inboxes(key_hash, name, receiving_until) VALUES ('other', 'Sky', 0)");
  const issue = db.prepare(setRecovery);
  const restore = db.prepare(redeemRecovery);
  const read = db.prepare(`SELECT id FROM gifts WHERE ${canReadGift}`);
  assert.equal(read.get("old")?.id, "gift");
  const deliver = db.prepare(deliverRandom);
  assert.equal(deliver.get("pending", "Ink", "Dots", "Pine", "Knot", "cat", "Hi", "Fortune", "old", "guest", null)?.recipient, "");
  assert.equal(read.get("other"), undefined);
  assert.equal(issue.get("unused", "unknown", 0), undefined);
  assert.ok(issue.get("first", "old", 0));
  assert.equal(issue.get("second", "old", 0), undefined);
  assert.ok(issue.get("replacement", "old", 1));
  assert.equal(restore.get("new", "first"), undefined);
  assert.ok(issue.get(null, "old", 1));
  assert.equal(restore.get("new", "replacement"), undefined);
  assert.ok(issue.get("final", "old", 0));
  assert.ok(restore.get("new", "final"));
  assert.equal(restore.get("another", "final"), undefined);
  assert.equal(issue.get("anything", "old", 0), undefined);
  assert.equal(read.get("old"), undefined);
  assert.equal(read.get("other"), undefined);
  assert.equal(read.get("new")?.id, "gift");
  assert.equal(db.prepare("SELECT receiving_until FROM inboxes WHERE key_hash = 'new'").get()?.receiving_until, 0);
  db.exec("UPDATE inboxes SET receiving_until = unixepoch() + 3600 WHERE key_hash = 'new'");
  assert.equal(db.prepare("SELECT inbox_id FROM gifts WHERE id='pending'").get()?.inbox_id, null);
  assert.ok(issue.get("next", "new", 0));
  db.close();
});

test("restoring an inbox into a guest browser keeps that guest's queued gift out of it", () => {
  const db = new DatabaseSync(":memory:");
  for (const migration of ["0001_gifts", "0002_inboxes", "0003_inbox_recovery", "0004_waiting_gifts", "0005_delivery_order", "0006_gift_requests"]) {
    db.exec(readFileSync(`migrations/${migration}.sql`, "utf8"));
  }
  const add = db.prepare("INSERT INTO inboxes (key_hash, name, receiving_until, queue_key) VALUES (?, ?, unixepoch() + ?, ?)");
  const read = db.prepare(`SELECT id FROM gifts WHERE ${canReadGift} ORDER BY seq`);
  const ids = (key: string) => read.all(key).map(row => row.id);
  add.run("old", "Sky", 0, "origin");
  db.exec("UPDATE inboxes SET recovery_hash = 'code'");
  db.prepare(deliverRandom).get("mine", "Ink", "Dots", "Pine", "Knot", "cat", "Hi", "Fortune", "", "guest", null);
  db.exec("BEGIN");
  assert.ok(db.prepare(redeemRecovery).get("new", "code"));
  db.prepare(adoptWaiting).run("new", "guest");
  db.exec("COMMIT");
  db.exec("UPDATE inboxes SET receiving_until = unixepoch() + 3600 WHERE key_hash = 'new'");
  assert.deepEqual(ids("new"), []);
  add.run("someone", "Alex", 3600, "someone");
  assert.deepEqual(ids("someone"), ["mine"]);
  assert.equal(db.prepare(adoptWaiting).run("missing", "guest").changes, 0);
  db.close();
});
