import assert from "node:assert/strict";
import test from "node:test";
import { accounts, seed } from "../../src/domain/seed.ts";
import { conversationSeed } from "../../src/domain/seed-conversations.ts";
import type { ChatEvent, Thread } from "../../src/domain/types.ts";

function fixture() {
  return {
    ...seed(),
    accounts: structuredClone(accounts),
    deleted: [],
    threads: [] as Thread[],
    events: [] as ChatEvent[],
    views: [],
  };
}
test("only A10 and A11, alternating buyer and mapped maker, one unread each", () => {
  const d = fixture(),
    rows = conversationSeed(d);
  assert.deepEqual(
    rows.threads.map((t) => t.listingId),
    ["L41", "L57", "L43", "L58"],
  );
  assert.equal(new Set(rows.threads.map((t) => t.id)).size, 4);
  assert.equal(rows.events.length, 12);
  assert.equal(rows.views.length, 10);
  const unread: string[] = [];
  for (const t of rows.threads) {
    const l = d.listings.find((l) => l.id === t.listingId)!;
    assert.deepEqual([t.title, t.makerId], [l.title, l.makerId]);
    const seller = d.accounts.find((a) => a.makerId === t.makerId)!.id;
    assert.deepEqual([t.buyerId, seller].sort(), ["A10", "A11"]);
    const events = rows.events.filter((e) => e.threadId === t.id);
    assert.ok(events.length >= 2);
    for (const [i, e] of events.entries()) {
      assert.equal(e.author, i % 2 ? seller : t.buyerId);
      assert.equal(e.type, "message");
      assert.ok(e.text.trim() && e.time > l.publishedAt);
      assert.equal(e.requestId, undefined);
      const receiver = e.author === seller ? t.buyerId : seller;
      const views = rows.views.filter((v) => v.seq === e.seq);
      if (views.length)
        assert.deepEqual(views, [{ owner: receiver, seq: e.seq }]);
      else {
        assert.equal(i, events.length - 1);
        unread.push(receiver);
      }
    }
  }
  assert.deepEqual(unread.sort(), ["A10", "A11"]);
  assert.deepEqual(
    rows.events.map((e) => e.seq),
    Array.from({ length: 12 }, (_, i) => i + 1),
  );
  assert.deepEqual(
    rows.events.map((e) => e.time),
    rows.events.map((e) => e.time).sort(),
  );
});
test("existing local messages and occupied pairs are untouched, new events append only", () => {
  const d = fixture();
  d.accounts.push({ id: "U-private", displayName: "محلی" });
  d.threads.push(
    {
      id: "local",
      buyerId: "U-private",
      listingId: "L41",
      makerId: "M11",
      title: "قبلی",
    },
    {
      id: "existing",
      buyerId: "A10",
      listingId: "L57",
      makerId: "M15",
      title: "سابقه",
    },
  );
  d.events.push(
    {
      seq: 1,
      threadId: "local",
      author: "U-private",
      time: "2026-11-01T00:00:00.000Z",
      type: "message",
      text: "خصوصی",
    },
    {
      seq: 2,
      threadId: "existing",
      author: "A10",
      time: "2026-11-01T01:00:00.000Z",
      type: "message",
      text: "قبلی",
    },
  );
  const before = structuredClone(d);
  const delta = conversationSeed(d);
  assert.deepEqual(d, before);
  assert.deepEqual(
    delta.threads.map((t) => t.listingId),
    ["L41", "L43", "L58"],
  );
  assert.equal(delta.events[0].seq, 3);
  assert.ok(
    delta.events.every((e) => !["local", "existing"].includes(e.threadId)),
  );
  assert.ok(delta.views.every((v) => v.seq > 2));
  const empty = { threads: [], events: [], views: [] };
  assert.deepEqual(
    conversationSeed({
      ...d,
      threads: [...d.threads, ...delta.threads],
      events: [...d.events, ...delta.events],
    }),
    empty,
  );
  assert.deepEqual(
    conversationSeed({ ...fixture(), conversationSeedVersion: 1 }),
    empty,
  );
});
test("deleted, missing, paused or edited listings and unrelated identities are skipped", () => {
  const d = fixture();
  d.listings = d.listings.filter((l) => l.id !== "L57");
  d.listings.find((l) => l.id === "L43")!.status = "unavailable";
  d.listings.find((l) => l.id === "L58")!.version++;
  const empty = { threads: [], events: [], views: [] };
  assert.deepEqual(conversationSeed({ ...d, deleted: [{ id: "L41" }] }), empty);
  d.accounts.find((a) => a.id === "A10")!.id = "U-other";
  assert.deepEqual(conversationSeed(d), empty);
});
