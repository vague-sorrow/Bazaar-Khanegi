import assert from "node:assert/strict";
import test from "node:test";
import { IDBFactory, IDBObjectStore } from "fake-indexeddb";
import { prepareRegistration } from "../../src/domain/local-auth.ts";
import { initialize } from "../../src/storage/market-db.ts";
import { open } from "../../src/storage/records.ts";

function done(tx: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}
test("v4 seed rollback, concurrent retry, local history, tombstone and account isolation", async (t) => {
  const f = new IDBFactory(),
    raw = await open(f);
  const registration = {
    mode: "register",
    username: "local.history",
    displayName: "حساب محلی",
    password: "safe-example-234",
  } as const;
  const { account, credential } = await prepareRegistration(registration);
  const stores = ["market", "threads", "events", "views"];
  const tx = raw.transaction(stores, "readwrite"),
    market = tx.objectStore("market"),
    read = market.get(1);
  read.onsuccess = () => {
    const core = read.result;
    core.accounts.push(account);
    core.credentials = [credential];
    core.saved.push({ id: "L05", owner: account.id, time: "t" });
    core.listings = core.listings.filter((l: { id: string }) => l.id !== "L43");
    core.deleted.push({
      id: "L43",
      makerId: "M11",
      version: 2,
      status: "deleted",
      deletedAt: "2026-12-01T12:00:00Z",
    });
    market.put(core, 1);
  };
  const local = {
    id: "prior",
    listingId: "L41",
    buyerId: account.id,
    makerId: "M11",
    title: "قبلی",
  };
  const event = {
    seq: 1,
    threadId: "prior",
    author: account.id,
    time: "2026-12-01T11:30:00Z",
    type: "message",
    text: "پیام قبلی",
  };
  tx.objectStore("threads").add(local);
  tx.objectStore("events").add(event);
  tx.objectStore("views").add({ seq: 1, owner: "A10" });
  tx.objectStore("threads").add({
    ...local,
    id: "occupied",
    listingId: "L57",
    buyerId: "A10",
    makerId: "M15",
  });
  tx.objectStore("events").add({
    ...event,
    seq: 2,
    threadId: "occupied",
    author: "A10",
  });
  await done(tx);
  const add = IDBObjectStore.prototype.add;
  const spy = t.mock.method(
    IDBObjectStore.prototype,
    "add",
    function (this: IDBObjectStore, ...args: Parameters<typeof add>) {
      if (this.name === "views") throw Error("injected failure");
      return add.apply(this, args);
    },
  );
  await assert.rejects(initialize(f), /injected failure/);
  spy.mock.restore();
  const verify = raw.transaction(stores),
    core = verify.objectStore("market").get(1),
    counts = stores.slice(1).map((k) => verify.objectStore(k).count());
  await done(verify);
  assert.equal(core.result.conversationSeedVersion, undefined);
  assert.deepEqual(
    counts.map((c) => c.result),
    [2, 2, 1],
  );
  raw.close();
  const [a, b] = await Promise.all([
    initialize(f, "A10"),
    initialize(f, "A11"),
  ]);
  const sa = await a.read(),
    sb = await b.read();
  assert.equal(sa.events.length, 10);
  assert.equal(sa.cards.length, 1);
  assert.equal(sa.cards[0].id, "sample-request-L41");
  assert.deepEqual(sa.events.slice(0, 2), [
    event,
    { ...event, seq: 2, threadId: "occupied", author: "A10" },
  ]);
  assert.deepEqual(sa.unread, [9, 10]);
  assert.deepEqual(sb.unread, [2]);
  assert.equal(sa.threads.filter((t) => t.listingId === "L57").length, 1);
  assert.ok(!sa.listings.some((l) => l.id === "L43"));
  assert.ok(!sa.threads.some((t) => t.listingId === "L43"));
  assert.ok(Object.values(sa.confirmedOrders).every((n) => n === 0));
  await a.markSeen(sa.events.find((e) => e.seq === 9)!.threadId, [9]);
  await a.markSeen(sa.events.find((e) => e.seq === 10)!.threadId, [10]);
  assert.deepEqual((await b.read()).unread, [2]);
  a.close();
  b.close();
  const reopened = await initialize(f, "A10");
  assert.deepEqual((await reopened.read()).unread, []);
  assert.deepEqual((await reopened.read()).events, sa.events);
  reopened.close();
  const user = await initialize(f);
  assert.equal(
    await user.authenticate({
      mode: "login",
      username: registration.username,
      password: registration.password,
    }),
    account.id,
  );
  const s = await user.read();
  assert.deepEqual(s.events, [event]);
  assert.deepEqual(s.threads, [local]);
  assert.deepEqual(s.saved, ["L05"]);
  user.close();
});

test("sample marker prevents restoration after removal and old demo accounts stay empty", async () => {
  const f = new IDBFactory(),
    db = await initialize(f, "A10");
  assert.equal((await db.read()).threads.length, 4);
  db.close();
  const raw = await open(f),
    tx = raw.transaction(
      ["threads", "events", "views", "cards", "openRequests"],
      "readwrite",
    );
  for (const key of ["threads", "events", "views", "cards", "openRequests"])
    tx.objectStore(key).clear();
  await done(tx);
  raw.close();
  const reopened = await initialize(f, "A10");
  assert.deepEqual((await reopened.read()).events, []);
  reopened.close();
  for (const id of ["A01", "A02", "A03"] as const) {
    const demo = await initialize(null, id),
      s = await demo.read();
    assert.deepEqual(
      [s.events, s.unread, s.threads, s.cards],
      [[], [], [], []],
    );
    demo.close();
  }
});

test("existing installation refreshes only unchanged expanded seed photos once", async () => {
  const f = new IDBFactory(),
    raw = await open(f);
  const tx = raw.transaction("market", "readwrite"),
    store = tx.objectStore("market"),
    request = store.get(1);
  request.onsuccess = () => {
    const core = request.result;
    core.conversationSeedVersion = 1;
    delete core.photoSeedVersion;
    core.listings.find((l: { id: string }) => l.id === "L37").photos = [0];
    const edited = core.listings.find((l: { id: string }) => l.id === "L38");
    edited.photos = [0];
    edited.version = 2;
    store.put(core, 1);
  };
  await done(tx);
  raw.close();
  for (let i = 0; i < 2; i++) {
    const db = await initialize(f, "A01"),
      d = await db.read();
    assert.deepEqual(d.listings.find((l) => l.id === "L37")?.photos, [9]);
    assert.deepEqual(d.listings.find((l) => l.id === "L38")?.photos, [0]);
    db.close();
  }
});

test("existing seeded chats upgrade requests once and never restore removed cards or touch a modified thread", async () => {
  const f = new IDBFactory(),
    db = await initialize(f, "A10");
  const prior = await db.read();
  db.close();
  const raw = await open(f);
  const tx = raw.transaction(
      ["market", "cards", "events", "openRequests"],
      "readwrite",
    ),
    store = tx.objectStore("market"),
    req = store.get(1);
  req.onsuccess = () => {
    const c = req.result;
    delete c.requestSeedVersion;
    store.put(c, 1);
  };
  tx.objectStore("cards").clear();
  tx.objectStore("openRequests").clear();
  tx.objectStore("events").delete(13);
  tx.objectStore("events").delete(14);
  await done(tx);
  raw.close();
  const upgraded = await initialize(f, "A10"),
    state = await upgraded.read();
  assert.deepEqual(state.events.slice(0, 12), prior.events.slice(0, 12));
  assert.deepEqual(
    state.cards.map((c) => [c.id, c.version, c.status]),
    [
      ["sample-request-L41", 1, "pending"],
      ["sample-request-L57", 1, "pending"],
    ],
  );
  assert.equal(state.events.length, 14);
  assert.ok(Object.values(state.confirmedOrders).every((n) => n === 0));
  await upgraded.mutate("cancel-demo-request", {
    type: "decision",
    id: "sample-request-L57",
    version: 1,
    to: "cancelled",
    text: "",
  });
  upgraded.close();
  const reopened = await initialize(f, "A10"),
    later = await reopened.read();
  assert.equal(later.events.length, 15);
  assert.equal(
    later.cards.find((c) => c.id === "sample-request-L57")?.status,
    "cancelled",
  );
  reopened.close();
});
