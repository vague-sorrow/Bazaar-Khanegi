import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { IDBFactory, IDBObjectStore } from "fake-indexeddb";
import { accounts, seed } from "../../src/domain/seed.ts";
import { validListing, categories } from "../../src/domain/categories.ts";
import { cityLocation } from "../../src/domain/locations.ts";
import { initialize } from "../../src/storage/market-db.ts";

function legacy() {
  const { makers, listings } = seed();
  return { makers: makers.slice(0, 9), listings: listings.slice(0, 36) };
}
test("unchanged DEMO fixture and complete second collection", () => {
  assert.equal(
    createHash("sha256")
      .update(JSON.stringify([legacy(), accounts.slice(0, 3)]))
      .digest("hex"),
    "5702a3c2f60722a8f3f78496377ab0f1b2aef7490acda7a82ac7d2da45ac9faa",
  );
  const { makers, listings } = seed();
  assert.equal(new Set(listings.map((l) => l.title)).size, 72);
  assert.equal(new Set(makers.map((m) => m.id)).size, 18);
  assert.equal(new Set(makers.slice(9).map((m) => m.city)).size, 9);
  for (const [i, c] of categories.entries()) {
    const batch = listings
      .slice(36)
      .filter((l) => l.leaf.startsWith(c.id + "."));
    assert.equal(batch.length, 4);
    for (const l of batch) {
      assert.ok(validListing(l), l.id);
      assert.ok(cityLocation(l.city));
      assert.equal(l.makerId, "M" + (10 + i));
      assert.ok(existsSync("public/photos/maker-" + l.makerId + ".webp"));
      assert.equal(l.photos[0], i + 9);
      for (const suffix of ["", "-sm"])
        assert.ok(existsSync("public/photos/" + (i + 9) + suffix + ".webp"));
    }
  }
});
test("v3 upgrade rolls back, applies once and preserves edits, local IDs, absences and tombstones", async (t) => {
  const f = new IDBFactory(),
    req = f.open("marketplace", 3);
  req.onupgradeneeded = () => {
    const db = req.result;
    const d = legacy();
    d.listings[0].title = "ویرایش قبلی";
    d.listings.pop();
    d.listings.pop();
    d.listings.push({ ...d.listings[0], id: "local-user" });
    d.makers[0].bio = "معرفی ویرایش شده";
    db.createObjectStore("market").add(
      {
        ...d,
        accounts: accounts.slice(0, 3),
        marker: 1,
        saved: [{ owner: "A01", id: "L35", time: "t" }],
        deleted: ["L35", "L37"].map((id) => ({
          id,
          status: "deleted",
          makerId: "M09",
          deletedAt: "t",
          version: 2,
        })),
      },
      1,
    );
    db.createObjectStore("operations").add({ pending: [], receipts: [] }, 1);
    for (const name of [
      "drafts",
      "events",
      "threads",
      "cards",
      "blobs",
      "views",
      "openRequests",
    ])
      db.createObjectStore(name);
  };
  await new Promise<void>((resolve, reject) => {
    req.onsuccess = () => {
      req.result.close();
      resolve();
    };
    req.onerror = reject;
  });
  const spy = t.mock.method(IDBObjectStore.prototype, "put", () => {
    throw Error("quota");
  });
  await assert.rejects(initialize(f));
  spy.mock.restore();
  assert.equal((await f.databases())[0].version, 3);
  for (let i = 0; i < 2; i++) {
    const db = await initialize(f, "A01"),
      d = await db.read();
    assert.equal(d.listings.length, 70);
    assert.equal(d.listings[0].title, "ویرایش قبلی");
    assert.equal(d.makers[0].bio, "معرفی ویرایش شده");
    assert.ok(d.listings.some((l) => l.id === "local-user"));
    assert.ok(!d.listings.some((l) => ["L35", "L36", "L37"].includes(l.id)));
    assert.deepEqual(d.saved, ["L35"]);
    assert.equal(d.choices.length, 5);
    assert.deepEqual(d.threads, []);
    db.close();
  }
  assert.equal((await f.databases())[0].version, 4);
});
test("new demo identities start with sample chats and open requests but no confirmed orders", async () => {
  const db = await initialize(new IDBFactory());
  for (const [id, makerId] of [
    ["A10", "M11"],
    ["A11", "M15"],
  ] as const) {
    await db.mutate("choose-" + id, { type: "login", id });
    const state = await db.read();
    assert.equal(state.account?.makerId, makerId);
    assert.equal(state.listings.filter((x) => x.makerId === makerId).length, 4);
    assert.equal(
      state.listings.filter((x) => x.status === "active").length,
      71,
    );
    assert.ok(Object.values(state.confirmedOrders).every((n) => n === 0));
    assert.deepEqual(state.threads.map((t) => t.listingId).sort(), [
      "L41",
      "L43",
      "L57",
      "L58",
    ]);
    assert.equal(state.events.length, 14);
    assert.ok(
      state.events.every(
        (e) =>
          ["message", "request"].includes(e.type) &&
          ["A10", "A11"].includes(e.author),
      ),
    );
    assert.deepEqual(state.unread, id === "A10" ? [12, 13] : [8, 14]);
    assert.deepEqual(
      state.cards.map((c) => [c.id, c.status]),
      [
        ["sample-request-L41", "pending"],
        ["sample-request-L57", "pending"],
      ],
    );
    assert.deepEqual(state.saved, []);
    await db.mutate("save-" + id, { type: "save", id: "L05", on: true });
  }
  db.close();
});
