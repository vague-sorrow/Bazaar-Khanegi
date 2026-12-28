import { reviewRequest } from "../../src/domain/request.ts";
import { calendar, isoDate } from "../../src/domain/draft.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { IDBFactory, IDBObjectStore } from "fake-indexeddb";
import { initialize } from "../../src/storage/market-db.ts";
import { seed, accounts } from "../../src/domain/seed.ts";
test("v2 upgrade keeps catalog, profiles, saves, draft, blob, intent and receipt", async () => {
  const f = new IDBFactory(),
    req = f.open("marketplace", 2);
  const hash = "a".repeat(64);
  req.onupgradeneeded = () => {
    const db = req.result,
      catalog = seed();
    catalog.listings[0].title = "عنوان قبلی";
    db.createObjectStore("market").add(
      {
        ...catalog,
        accounts: accounts.map((a) => ({ ...a, displayName: "اسم قبلی" })),
        marker: 1,
        deleted: [],
        saved: [{ owner: "A01", id: "L05", time: "t" }],
      },
      1,
    );
    db.createObjectStore("blobs").add(
      new Blob(["x"], { type: "image/png" }),
      hash,
    );
    db.createObjectStore("drafts", { keyPath: "id" }).add({
      id: "d",
      owner: "A01",
      photos: [hash],
      step: 1,
      draftVersion: 1,
      fields: {},
    });
    db.createObjectStore("openRequests", { keyPath: "requestId" });
    db.createObjectStore("operations").add(
      {
        pending: [
          {
            owner: "A01",
            operationId: "p",
            action: { type: "save", id: "L21", on: true },
            fingerprint: '["save","L21",true]',
          },
        ],
        receipts: [
          {
            owner: "A01",
            operationId: "r",
            result: "L05",
            fingerprint: '["save","L05",true]',
            time: "t",
            version: 1,
          },
        ],
      },
      1,
    );
  };
  await new Promise<void>((resolve, reject) => {
    req.onsuccess = () => {
      req.result.close();
      resolve();
    };
    req.onerror = reject;
  });
  const db = await initialize(f, "A01"),
    s = await db.read();
  assert.equal((await f.databases())[0].version, 4);
  assert.equal(s.account?.displayName, "اسم قبلی");
  assert.equal(s.listings[0].title, "عنوان قبلی");
  assert.deepEqual(s.saved, ["L05"]);
  assert.equal(await s.blobs.get(s.drafts[0].photos[0] as string)?.text(), "x");
  assert.equal(s.pending[0].operationId, "p");
  await assert.rejects(db.mutate("r", { type: "save", id: "L05", on: false }));
  assert.deepEqual(s.threads, []);
});
const message = { type: "message", id: "L05", text: " سلام " } as const;
test("two-sided messages are private, unique, replayable and seen individually", async () => {
  const f = new IDBFactory(),
    b = await initialize(f, "A01"),
    m = await initialize(f, "A02"),
    other = await initialize(f, "A03");
  await assert.rejects(b.mutate("empty", { ...message, text: "  " }));
  await assert.rejects(m.mutate("self", message));
  assert.deepEqual((await b.read()).threads, []);
  const thread = await b.mutate("send", message);
  assert.equal(await b.mutate("send", message), thread);
  await assert.rejects(b.mutate("send", { ...message, text: "other" }));
  const reply = { ...message, id: thread, thread: true, text: "درود" };
  await assert.rejects(other.mutate("foreign", reply));
  await m.mutate("reply", reply);
  await b.mutate("more", message);
  assert.deepEqual((await other.read()).events, []);
  const s = await m.read();
  assert.equal(s.threads.length, 1);
  assert.deepEqual(
    s.events.map((e) => e.text),
    ["سلام", "درود", "سلام"],
  );
  // Fourteen sample events (twelve messages, two pending requests) precede these events in the global sequence.
  assert.deepEqual(s.events.map(e => e.seq), [15, 16, 17]);
  assert.deepEqual(s.unread, [15, 17]);
  await m.markSeen(thread, [17]);
  assert.deepEqual((await m.read()).unread, [15]);
  await (await initialize(f, "A02")).markSeen(thread, [15]);
  assert.deepEqual((await m.read()).unread, []);
  assert.deepEqual((await b.read()).unread, [16]);
  await assert.rejects(other.markSeen(thread, [16]));
});
const order = {
  type: "request",
  id: "L05",
  version: 1,
  quantity: "۲",
  delivery: "local",
  options: { flavor: "گردویی" },
  note: "برای مهمانی",
  personal: "",
  date: "",
} as const;
test("one reviewed request per pair with exact immutable values", async () => {
  const f = new IDBFactory(),
    b = await initialize(f, "A01"),
    m = await initialize(f, "A02");
  for (const bad of [
    { options: {} as Record<string, string> },
    { options: { flavor: "other" } },
    { quantity: "۱٫۱" },
    { version: 2 },
    { delivery: "post" as const },
    { date: "2000-02-30" },
    { personal: "x" },
  ])
    await assert.rejects(b.mutate("bad", { ...order, ...bad }));
  assert.equal((await b.read()).threads.length, 0);
  const id = await b.mutate("submit", order);
  await assert.rejects(b.mutate("duplicate", order));
  const s = await m.read();
  assert.deepEqual(s.blocked, ["L05"]);
  assert.equal(s.cards[0].id, id);
  assert.equal(s.cards[0].snapshot.total, 560000);
  assert.equal(s.cards[0].status, "pending");
  assert.deepEqual(s.unread, [15]);
});
test("atomic coordination, stale cancellation, finality and new card", async (t) => {
  const f = new IDBFactory(),
    b = await initialize(f, "A01"),
    m = await initialize(f, "A02"),
    id = await b.mutate("submit", order);
  const decision = {
    type: "decision",
    id,
    version: 1,
    to: "coordination",
    text: " فردا؟ ",
  } as const;
  await assert.rejects(m.mutate("empty", { ...decision, text: " " }));
  await assert.rejects(b.mutate("wrong", decision));
  const put = IDBObjectStore.prototype.put;
  const spy = t.mock.method(
    IDBObjectStore.prototype,
    "put",
    function (this: IDBObjectStore, ...args: Parameters<typeof put>) {
      if (this.name === "cards") throw Error("quota");
      return put.apply(this, args);
    },
  );
  await assert.rejects(m.mutate("ask", decision), /quota/);
  spy.mock.restore();
  assert.equal((await b.read()).events.length, 1);
  assert.equal((await b.read()).cards[0].status, "pending");
  await m.mutate("ask", decision);
  await assert.rejects(
    b.mutate("late", { ...decision, to: "cancelled", text: "" }),
  );
  assert.deepEqual((await b.read()).unread, [16]);
  await b.mutate("ordinary", message);
  await m.mutate("accept", {
    ...decision,
    to: "accepted",
    version: 2,
    text: "",
  });
  assert.equal((await b.read()).cards[0].version, 3);
  await assert.rejects(
    m.mutate("change", { ...decision, to: "rejected", version: 3 }),
  );
  assert.equal(await b.mutate("submit", order), id);
  const next = await b.mutate("fresh", order);
  await b.mutate("cancel", {
    ...decision,
    id: next,
    to: "cancelled",
    text: "",
  });
  await assert.rejects(m.mutate("late", { ...decision, id: next }));
  assert.equal((await b.read()).threads.length, 1);
  assert.equal((await b.read()).events.length, 6);
});
test("inconsistent open index fails closed", async () => {
  const f = new IDBFactory(),
    db = await initialize(f, "A01");
  await db.mutate("order", order);
  const req = f.open("marketplace");
  await new Promise<void>((resolve, reject) => {
    req.onsuccess = () => {
      const tx = req.result.transaction("openRequests", "readwrite");
      tx.objectStore("openRequests").clear();
      tx.oncomplete = () => {
        req.result.close();
        resolve();
      };
      tx.onabort = reject;
    };
  });
  await assert.rejects(db.read());
});
test("local Persian day and exact estimates, all option combinations", () => {
  const l = seed().listings.find((l) => l.id === "L21")!,
    now = new Date(2026, 2, 21, 23, 59);
  const check = (date: string) =>
    reviewRequest(l, { ...order, delivery: "post", options: {}, date }, now);
  assert.equal(isoDate("۱۴۰۵/۰۱/۰۱"), "2026-03-21");
  assert.equal(calendar.format(new Date("2026-03-21")), "۱۴۰۵/۰۱/۰۱");
  assert.ok(check("2026-03-20").errors.date);
  assert.ok(check("2026-03-21").warning);
  assert.equal(check("2026-03-23").warning, false);
  const shirt = seed().listings.find((l) => l.leaf === "textile.clothing")!;
  for (const color of ["آبی", "کرم"])
    for (const size of ["EU 38", "EU 40"]) {
      const review = reviewRequest(shirt, {
        ...order,
        delivery: shirt.delivery[0],
        options: { color, size },
      });
      assert.deepEqual(review.errors, {});
      assert.equal(review.total, 1900000);
    }
  assert.ok(
    reviewRequest(shirt, { ...order, options: { color: "سفید", size: "" } })
      .errors.size,
  );
  assert.equal(
    reviewRequest(
      { ...l, unit: "kg", price: { kind: "fixed", amount: 1002 } },
      { ...order, quantity: "۱٫۲۵" },
    ).total,
    1253,
  );
  assert.equal(
    reviewRequest({ ...l, price: { kind: "negotiable" } }, order).total,
    null,
  );
});
test("delete first blocks new conversation, request first preserves snapshot through profile and listing edits", async () => {
  const f = new IDBFactory(),
    b = await initialize(f, "A01"),
    m = await initialize(f, "A02");
  const remove = {
    type: "delete",
    id: "L05",
    version: 1,
    draftId: "",
    draftVersion: 0,
  } as const;
  await m.mutate("delete", { ...remove, id: "L06" });
  await assert.rejects(b.mutate("late", { ...message, id: "L06" }));
  await assert.rejects(
    b.mutate("late", { ...order, id: "L06", options: { flavor: "شکلاتی" } }),
  );
  assert.deepEqual((await b.read()).threads, []);
  const id = await b.mutate("new", { ...order, date: "2031-03-25" });
  await assert.rejects(m.mutate("remove", remove));
  await m.mutate("final", {
    type: "decision",
    id,
    version: 1,
    to: "rejected",
    text: "دیر است",
  });
  const card = (await b.read()).cards[0];
  await m.mutate("rename", {
    type: "profile",
    id: "A02",
    displayName: "نام",
    version: 0,
    business: { name: "جدید", city: "قم", bio: "" },
  });
  const draft = await m.edit(order.id);
  Object.assign(draft.fields, {
    amount: "۲۰۰۰",
    unit: "piece",
    local: "",
    post: "yes",
    title: "عنوان جدید",
  });
  const copy = await m.saveDraft({ ...draft, step: 3 });
  await m.mutate("publish", {
    type: "publish",
    id: copy.id,
    version: copy.draftVersion,
    base: 1,
    first: false,
  });
  await assert.rejects(b.mutate("old", order));
  await m.mutate("remove", { ...remove, version: 2 });
  assert.deepEqual((await b.read()).cards, [card]);
  assert.deepEqual((await m.read()).cards, [card]);
});
test("decision race commits one event, foreign and wrong roles are rejected", async () => {
  const f = new IDBFactory(),
    b = await initialize(f, "A01"),
    m = await initialize(f, "A02"),
    other = await initialize(f, "A03");
  const id = await b.mutate("submit", order);
  const accept = {
    type: "decision",
    id,
    version: 1,
    to: "accepted",
    text: "",
  } as const;
  const cancel = { ...accept, to: "cancelled" } as const;
  await assert.rejects(m.mutate("wrong", cancel));
  await assert.rejects(b.mutate("wrong", accept));
  await assert.rejects(other.mutate("wrong", cancel));
  const race = await Promise.allSettled([
    b.mutate("cancel", cancel),
    m.mutate("accept", accept),
  ]);
  assert.equal(race.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal((await b.read()).events.length, 2);
  assert.deepEqual((await m.read()).blocked, []);
});

test("event failure rolls back first thread, card, guard and receipt together; retry once", async (t) => {
  const f = new IDBFactory(),
    db = await initialize(f, "A01"),
    seller = await initialize(f, "A02");
  const add = IDBObjectStore.prototype.add;
  const spy = t.mock.method(
    IDBObjectStore.prototype,
    "add",
    function (this: IDBObjectStore, ...args: Parameters<typeof add>) {
      if (this.name === "events") throw Error("quota");
      return add.apply(this, args);
    },
  );
  await assert.rejects(db.mutate("retry", order), /quota/);
  spy.mock.restore();
  const s = await db.read();
  assert.deepEqual(
    [
      s.cards,
      s.events,
      s.threads,
      s.chatResults,
      (await seller.read()).blocked,
    ],
    [[], [], [], [], []],
  );
  assert.equal(s.pending.length, 1);
  const tab = await initialize(f, "A01");
  const [a, b] = await Promise.all([
    db.mutate("retry", order),
    tab.mutate("retry", order),
  ]);
  assert.equal(a, b);
  assert.equal((await tab.read()).cards.length, 1);
});
test("request and message payloads cannot inject a file into history or collide across targets", async () => {
  const db = await initialize(null, "A02");
  await assert.rejects(
    db.mutate("invalid", {
      ...order,
      id: "L21",
      delivery: "post",
      options: new Blob(["x"]) as unknown as Record<string, string>,
    }),
  );
  await assert.rejects(
    db.mutate("invalid", {
      ...message,
      id: "L21",
      thread: "yes" as unknown as boolean,
    }),
  );
  assert.deepEqual((await db.read()).threads, []);
});

test("three unique conversations for two buyers and two listings of one maker", async () => {
  const f = new IDBFactory(),
    a = await initialize(f, "A01"),
    b = await initialize(f, "A03"),
    seller = await initialize(f, "A02");
  const t1 = await a.mutate("first", message);
  const t2 = await a.mutate("second", { ...message, id: "L06" });
  const t3 = await b.mutate("third", message);
  assert.equal(new Set([t1, t2, t3]).size, 3);
  assert.equal((await seller.read()).threads.length, 3);
  assert.deepEqual(
    (await a.read()).threads.map((t) => t.id).sort(),
    [t1, t2].sort(),
  );
  assert.deepEqual(
    (await b.read()).threads.map((t) => t.id),
    [t3],
  );
  const card = await a.mutate("ordered", order);
  assert.equal((await a.read()).cards.find((c) => c.id === card)?.threadId, t1);
  assert.equal((await seller.read()).threads.length, 3);
});
test("two real open requests survive pause and block deletion until both close", async () => {
  const f = new IDBFactory(),
    a = await initialize(f, "A01"),
    b = await initialize(f, "A03"),
    seller = await initialize(f, "A02");
  const ca = await a.mutate("first", order);
  const cb = await b.mutate("second", order);
  assert.equal((await seller.read()).cards.length, 2);
  await seller.mutate("pause", {
    type: "status",
    id: "L05",
    version: 1,
    status: "unavailable",
  });
  assert.equal(
    (await a.read()).listings.find((l) => l.id === "L05")?.status,
    "unavailable",
  );
  assert.equal((await a.read()).cards[0].status, "pending");
  await seller.mutate("reject", {
    type: "decision",
    id: ca,
    version: 1,
    to: "rejected",
    text: "",
  });
  const del = {
    type: "delete",
    id: "L05",
    version: 2,
    draftId: "",
    draftVersion: 0,
  } as const;
  await assert.rejects(seller.mutate("remove", del));
  assert.equal(
    (await b.read()).cards.find((c) => c.id === cb)?.status,
    "pending",
  );
  await b.mutate("cancel", {
    type: "decision",
    id: cb,
    version: 1,
    to: "cancelled",
    text: "",
  });
  await seller.mutate("remove-final", del);
  assert.equal(
    (await a.read()).cards.find((c) => c.id === ca)?.status,
    "rejected",
  );
  assert.equal(
    (await b.read()).cards.find((c) => c.id === cb)?.status,
    "cancelled",
  );
  assert.equal((await seller.read()).blocked.length, 0);
  assert.equal(
    (await seller.read()).listings.some((l) => l.id === "L05"),
    false,
  );
});
test("cancellation and coordination respect the winner in either order", async () => {
  for (const first of ["cancelled", "coordination"] as const) {
    const f = new IDBFactory(),
      a = await initialize(f, "A01"),
      m = await initialize(f, "A02");
    const id = await a.mutate("order", order);
    const cancel = {
      type: "decision",
      id,
      version: 1,
      to: "cancelled",
      text: "",
    } as const;
    const coordinate = {
      type: "decision",
      id,
      version: 1,
      to: "coordination",
      text: "فردا؟",
    } as const;
    if (first === "cancelled") {
      await a.mutate("cancelled", cancel);
      await assert.rejects(m.mutate("late-coordinate", coordinate));
    } else {
      await m.mutate("coordinate", coordinate);
      await assert.rejects(a.mutate("late-cancel", cancel));
    }
    const view = await a.read();
    assert.equal(view.cards[0].status, first);
    assert.equal(view.events.length, 2);
    if (first === "coordination") {
      assert.equal(view.events[1].text, "فردا؟");
      await a.mutate("confirmed-cancel", { ...cancel, version: 2 });
      assert.equal((await a.read()).cards[0].status, "cancelled");
      assert.equal((await a.read()).events.length, 3);
    }
  }
});
