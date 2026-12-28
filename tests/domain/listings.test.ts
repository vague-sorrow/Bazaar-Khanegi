import test from "node:test";
import assert from "node:assert/strict";
import { IDBFactory, IDBObjectStore } from "fake-indexeddb";
import { initialize } from "../../src/storage/market-db.ts";
import { seed } from "../../src/domain/seed.ts";
test("v1 upgrade preserves account saves, guest, catalog and receipt without reseeding", async () => {
  const f = new IDBFactory(),
    req = f.open("marketplace", 1),
    catalog = seed();
  catalog.listings[0].title = "نسخه قبلی";
  req.onupgradeneeded = () =>
    req.result.createObjectStore("market").add(
      {
        ...catalog,
        marker: 1,
        deleted: [],
        pending: [],
        receipts: [
          {
            owner: "A03",
            operationId: "old",
            fingerprint: '["save","L05",true]',
            result: "L05",
            time: "t",
            version: 1,
          },
        ],
        saved: [
          { owner: "A03", id: "L05", time: "t" },
          { owner: "guest", id: "L21", time: "t" },
        ],
      },
      1,
    );
  await new Promise<void>((resolve, reject) => {
    req.onsuccess = () => {
      req.result.close();
      resolve();
    };
    req.onerror = reject;
  });
  const db = await initialize(f, "A03");
  assert.equal((await f.databases())[0].version, 4);
  const state = await db.read();
  assert.equal(state.listings[0].title, "نسخه قبلی");
  assert.deepEqual(state.saved, ["L05"]);
  assert.equal(state.account?.id, "A03");
  await assert.rejects(
    db.mutate("old", { type: "save", id: "L05", on: false }),
  );
  db.logout();
  assert.deepEqual((await db.read()).saved, ["L21"]);
});
test("interrupted seed leaves no marker or partial catalog", async (t) => {
  const f = new IDBFactory();
  const spy = t.mock.method(
    IDBObjectStore.prototype,
    "add",
    function (this: IDBObjectStore) {
      this.transaction.abort();
    },
  );
  await assert.rejects(initialize(f));
  spy.mock.restore();
  assert.equal((await f.databases()).length, 0);
  assert.equal((await (await initialize(f)).read()).listings.length, 72);
});
test("one working copy, versioned autosave, no cross-account access", async () => {
  const f = new IDBFactory(),
    a = await initialize(f, "A02"),
    b = await initialize(f, "A02"),
    other = await initialize(f, "A03");
  const [x, y] = await Promise.all([a.edit("L05"), b.edit("L05")]);
  assert.equal(x.id, y.id);
  assert.equal(x.fields.title, "شیرینی گردویی");
  await assert.rejects(other.edit("L05"));
  await assert.rejects(other.saveDraft(x));
  x.step = 2;
  x.fields.title = "";
  y.fields.title = "دیگر";
  const results = await Promise.allSettled([a.saveDraft(x), b.saveDraft(y)]);
  assert.deepEqual(
    results.map((r) => r.status),
    ["fulfilled", "rejected"],
  );
  const d = (await (await initialize(f, "A02")).read()).drafts[0];
  assert.equal(d.step, 2);
  assert.equal(d.fields.title, "");
  assert.equal(d.draftVersion, 2);
  assert.deepEqual((await other.read()).drafts, []);
});
import { editing, review, changeLeaf, blank } from "../../src/domain/draft.ts";
test("all seed edits round trip. changing category keeps compatible fields only", () => {
  for (const l of seed().listings) {
    const d = editing("A01", l);
    const r = review(d);
    assert.deepEqual(r.errors, {}, l.id);
    assert.deepEqual({ ...l, ...r.values }, l);
    d.fields.title = " ";
    assert.ok(review(d).errors.title);
  }
  const d = editing("A01", seed().listings[0]);
  Object.assign(d.fields, {
    leaf: "textile.clothing",
    material: "کتان",
    size: "EU 38",
    amount: "۱۲٬۰۰۰",
    kind: "fixed",
  });
  const changed = changeLeaf(d, "textile.bag");
  assert.equal(changed.fields.size, undefined);
  assert.equal(changed.fields.material, "کتان");
  assert.deepEqual(changed.photos, d.photos);
  assert.equal(review(changed).values.price.amount, 12000);
  changed.fields.size = "نامرتبط";
  assert.ok(Object.keys(review(changed).errors).length);
});
import { readFileSync } from "node:fs";
import { dimensions, photoId, checkBudget } from "../../src/domain/photos.ts";
const photo = new Blob([readFileSync("public/photos/0-sm.webp")], {
  type: "image/webp",
});
test("actual format, sizes, pixel limits and shared blob budget", async () => {
  const bytes = new Uint8Array(await photo.arrayBuffer());
  assert.doesNotThrow(() => dimensions(bytes, photo.type));
  assert.throws(() => dimensions(bytes, "image/png"), /نوع/);
  assert.throws(() => dimensions(bytes.slice(0, 5), photo.type));
  const png = new Uint8Array(5242880),
    v = new DataView(png.buffer);
  png.set([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82]);
  v.setUint32(16, 4000);
  v.setUint32(20, 4000);
  dimensions(png, "image/png");
  v.setUint32(16, 16000001);
  v.setUint32(20, 1);
  assert.throws(() => dimensions(png, "image/png"), /پیکسل/);
  assert.throws(() => dimensions(new Uint8Array(5242881), "image/png"), /حجم/);
  const map = new Map([["a", new Blob([new Uint8Array(67108864)])]]);
  checkBudget(map);
  map.set("b", new Blob(["x"]));
  assert.throws(() => checkBudget(map), /۶۴/);
});
async function createDraft(db: Awaited<ReturnType<typeof initialize>>) {
  const d = blank("A03"),
    id = await photoId(photo);
  d.photos = [id];
  d.step = 3;
  Object.assign(d.fields, {
    leaf: "textile.bag",
    title: "کیف",
    material: "کتان",
    city: "رشت",
    description: "دست دوز",
    amount: "۲٬۰۰۰",
    post: "yes",
    name: "کارگاه",
    makerCity: "یزد",
  });
  return db.saveDraft(d, new Map([[id, photo]]));
}
test("first publication rollback, retry, unseen receipt", async (t) => {
  const f = new IDBFactory(),
    db = await initialize(f, "A03"),
    draft = await createDraft(db);
  const a = {
    type: "publish" as const,
    id: draft.id,
    version: 1,
    base: 0,
    first: true,
  };
  const other = await initialize(f, "A01");
  assert.equal((await other.read()).blobs.size, 0);
  await assert.rejects(other.mutate("publish", a));
  const put = IDBObjectStore.prototype.put;
  const spy = t.mock.method(
    IDBObjectStore.prototype,
    "put",
    function (this: IDBObjectStore, ...args: Parameters<typeof put>) {
      if (this.name === "market")
        throw new DOMException("quota", "QuotaExceededError");
      return put.apply(this, args);
    },
  );
  await assert.rejects(db.mutate("publish", a));
  spy.mock.restore();
  const before = await db.read();
  assert.deepEqual(
    [
      before.listings.length,
      before.makers.length,
      before.account?.makerId,
      before.drafts.length,
      before.pending.length,
    ],
    [72, 18, undefined, 1, 1],
  );
  await assert.rejects(db.saveDraft(draft));
  const retry = await initialize(f, "A03");
  const [id, replayed] = await Promise.all([
    retry.mutate("publish", a),
    db.mutate("publish", a),
  ]);
  assert.equal(id, replayed);
  const result = await (await initialize(f, "A03")).read();
  assert.deepEqual(
    [
      result.listings.length,
      result.makers.length,
      result.drafts.length,
      result.unseen[0].result,
    ],
    [73, 19, 0, id],
  );
  assert.equal(
    result.listings.find((l) => l.id === id)?.makerId,
    result.account?.makerId,
  );
  assert.equal(result.blobs.size, 1);
  await retry.observe("publish");
  assert.deepEqual((await db.read()).unseen, []);
  await assert.rejects(db.saveDraft(draft));
  await assert.rejects(db.mutate("publish", { ...a, version: 2 }));
});
test("paused edit preserves date and status. deletion checks every open request and exact draft", async () => {
  const f = new IDBFactory(),
    db = await initialize(f, "A02"),
    id = "L05";
  const old = (await db.read()).listings.find((x) => x.id === id)!;
  const buyers = await Promise.all([
    initialize(f, "A01"),
    initialize(f, "A03"),
  ]);
  const cards = await Promise.all(
    buyers.map((b) =>
      b.mutate("submit", {
        type: "request",
        id,
        version: 1,
        quantity: "2",
        delivery: "local",
        options: { flavor: "گردویی" },
        personal: "",
        note: "",
        date: "",
      }),
    ),
  );
  const cancel = (i: number) =>
    buyers[i].mutate("cancel", {
      type: "decision",
      id: cards[i],
      version: 1,
      to: "cancelled",
      text: "",
    });
  await db.mutate("save", { type: "save", id, on: true });
  await db.mutate("pause", {
    type: "status",
    id,
    version: 1,
    status: "unavailable",
  });
  let d = await db.edit(id);
  d.step = 3;
  d.fields.title = "اصلاح";
  d = await db.saveDraft(d);
  await db.mutate("edit", {
    type: "publish",
    id: d.id,
    version: 2,
    base: 2,
    first: false,
  });
  const edited = (await db.read()).listings.find((x) => x.id === id)!;
  assert.deepEqual(
    [edited.title, edited.status, edited.publishedAt],
    ["اصلاح", "unavailable", old.publishedAt],
  );
  await assert.rejects(db.saveDraft(d));
  const next = await db.edit(id);
  const remove = {
    type: "delete" as const,
    id,
    version: 3,
    draftId: next.id,
    draftVersion: 1,
  };
  await assert.rejects(db.mutate("missing", { ...remove, draftId: "" }));
  await cancel(0);
  await assert.rejects(db.mutate("remove", remove), /باز/);
  await cancel(1);
  await db.mutate("remove2", remove);
  const state = await db.read();
  assert.equal(state.deleted[0].version, 4);
  assert.equal(state.cards.length, 2);
  assert.equal(state.cards[0].snapshot.title, old.title);
  await buyers[0].mutate("after", {
    type: "message",
    thread: true,
    id: (await buyers[0].read()).threads[0].id,
    text: "پس از حذف",
  });
  assert.deepEqual(state.saved, [id]);
  assert.equal(state.drafts.length, 0);
  await assert.rejects(db.saveDraft(next));
});
test("profile name, business, private photo and listing city stay independent", async () => {
  const f = new IDBFactory(),
    db = await initialize(f, "A02"),
    before = await db.read(),
    id = await photoId(photo);
  const a = {
    type: "profile" as const,
    id: "A02" as const,
    version: 0,
    displayName: "نام جدید",
    photo: id,
    business: { name: "کارگاه جدید", city: "ساری", bio: "" },
  };
  await db.mutate("profile", a, new Map([[id, photo]]));
  await assert.rejects(db.mutate("profile", { ...a, displayName: "دیگر" }));
  const now = await (await initialize(f, "A02")).read();
  assert.equal(now.account?.displayName, "نام جدید");
  assert.equal(now.makers[1].city, "ساری");
  assert.deepEqual(now.listings, before.listings);
  assert.notEqual(before.makers[1].name, now.makers[1].name);
  assert.equal((await (await initialize(f)).read()).blobs.size, 0);
});
test("last reference releases a shared blob", async () => {
  const db = await initialize(new IDBFactory(), "A03");
  for (const first of [true, false]) {
    const draft = await createDraft(db);
    await db.mutate(draft.id, {
      type: "publish",
      id: draft.id,
      version: 1,
      base: 0,
      first,
    });
  }
  const state = await db.read();
  const own = state.listings.filter(
    (x) => x.makerId === state.account?.makerId,
  );
  assert.equal(own.length, 2);
  for (const [i, l] of own.entries()) {
    await db.mutate(l.id, {
      type: "delete",
      id: l.id,
      version: 1,
      draftId: "",
      draftVersion: 0,
    });
    assert.equal((await db.read()).blobs.size, 1 - i);
  }
});
test("reject invalid photos, unknown attributes, stale base and late resurrection", async () => {
  const db = await initialize(new IDBFactory(), "A03");
  const d = await createDraft(db);
  await assert.rejects(
    db.saveDraft({ ...d, photos: Array(7).fill(d.photos[0]) }),
  );
  await assert.rejects(db.saveDraft({ ...d, photos: ["missing"] }));
  await assert.rejects(db.saveDraft({ ...d, photos: [undefined as never] }));
  await assert.rejects(db.saveDraft({ ...d, baseListingVersion: 1 }));
  const invalid = await db.saveDraft({
    ...d,
    fields: { ...d.fields, unknownField: "ناشناخته" },
  });
  await assert.rejects(
    db.mutate("invalid", {
      type: "publish",
      id: d.id,
      base: 0,
      first: true,
      version: invalid.draftVersion,
    }),
  );
  await db.mutate("discard", {
    type: "discard",
    id: d.id,
    version: invalid.draftVersion,
  });
  await assert.rejects(db.saveDraft(invalid));
  assert.equal((await db.read()).blobs.size, 0);
});
test("upgrade abort leaves v1 and its saved data intact", async (t) => {
  const f = new IDBFactory(),
    req = f.open("marketplace", 1);
  req.onupgradeneeded = () =>
    req.result.createObjectStore("market").add(
      {
        ...seed(),
        marker: 1,
        deleted: [],
        pending: [],
        receipts: [],
        saved: [{ owner: "A02", id: "L05", time: "t" }],
      },
      1,
    );
  await new Promise<void>((resolve, reject) => {
    req.onsuccess = () => {
      req.result.close();
      resolve();
    };
    req.onerror = reject;
  });
  const spy = t.mock.method(IDBObjectStore.prototype, "put", () => {
    throw Error("failed upgrade");
  });
  await assert.rejects(initialize(f));
  spy.mock.restore();
  assert.equal((await f.databases())[0].version, 1);
  assert.deepEqual((await (await initialize(f, "A02")).read()).saved, ["L05"]);
});
test("maker date uses a real Persian calendar day and stays ISO in the listing", () => {
  const l = seed().listings.find((x) => x.id === "L05")!,
    d = editing("A02", l);
  d.fields.readyDate = "۱۴۰۳/۱۲/۳۰";
  assert.equal(review(d).values.attrs.readyDate, "2025-03-20");
  d.fields.readyDate = "۱۴۰۲/۱۲/۳۰";
  assert.ok(review(d).errors.readyDate);
  const next = editing("A02", {
    ...l,
    attrs: { ...l.attrs, readyDate: "2025-03-20" },
  });
  assert.equal(review(next).values.attrs.readyDate, "2025-03-20");
});
test("failed replacement preserves last saved photo and step, logout invalidates in-flight hashing", async (t) => {
  const f = new IDBFactory(),
    db = await initialize(f, "A03");
  const d = await createDraft(db);
  const second = new Blob([readFileSync("public/photos/1-sm.webp")], {
      type: "image/webp",
    }),
    id = await photoId(second),
    files = new Map([[id, second]]);
  const next = { ...d, step: 1 as const, photos: [id] };
  const original = IDBObjectStore.prototype.put;
  const spy = t.mock.method(
    IDBObjectStore.prototype,
    "put",
    function (this: IDBObjectStore, ...args: Parameters<typeof original>) {
      if (this.name === "drafts")
        throw new DOMException("quota", "QuotaExceededError");
      return original.apply(this, args);
    },
  );
  await assert.rejects(db.saveDraft(next, files));
  spy.mock.restore();
  const state = await db.read();
  assert.deepEqual(state.drafts, [d]);
  assert.deepEqual([...state.blobs.keys()], d.photos);
  const late = db.saveDraft(next, files);
  db.logout();
  await assert.rejects(late);
  await db.mutate("return", { type: "login", id: "A03" });
  assert.deepEqual((await db.read()).drafts, [d]);
});
test("version change and cancellation protect the public copy", async () => {
  const db = await initialize(new IDBFactory(), "A02"),
    d = await db.edit("L05");
  await db.mutate("pause", {
    type: "status",
    id: "L05",
    version: 1,
    status: "unavailable",
  });
  await assert.rejects(db.saveDraft({ ...d, step: 3 }));
  await assert.rejects(
    db.mutate("old", {
      type: "publish",
      id: d.id,
      version: d.draftVersion,
      base: 1,
      first: false,
    }),
  );
  await db.mutate("discard", { type: "discard", id: d.id, version: 1 });
  const now = await db.read();
  assert.equal(now.listings.find((l) => l.id === "L05")?.status, "unavailable");
  assert.deepEqual(now.drafts, []);
});
