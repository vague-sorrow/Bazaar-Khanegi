import test from "node:test";
import assert from "node:assert/strict";
import { IDBFactory, IDBObjectStore } from "fake-indexeddb";
import { initialize } from "../../src/storage/market-db.ts";
const save = (id: string, on = true) => ({ type: "save" as const, id, on });
test("two sessions merge once, restore, isolate and replay", async () => {
  const factory = new IDBFactory();
  const a = await initialize(factory, "A01"),
    g = await initialize(factory);
  await Promise.all([a.mutate("first", save("L05")), g.mutate("second", save("L21"))]);
  await g.mutate("third", save("L05"));
  await g.mutate("login", { type: "login", id: "A01" });
  assert.deepEqual((await a.read()).saved.sort(), ["L05", "L21"]);
  await a.mutate("remove", save("L05", false));
  await a.mutate("first", save("L05"));
  await assert.rejects(a.mutate("first", save("L05", false)));
  assert.deepEqual((await g.read()).saved, ["L21"]);
  g.logout();
  assert.deepEqual((await g.read()).saved, []);
  await g.mutate("switch", { type: "login", id: "A03" });
  assert.deepEqual((await g.read()).saved, []);
  assert.deepEqual((await (await initialize(factory, "A01")).read()).saved, ["L21"]);
});
test("failed merge preserves both collections and retries the original intent", async (t) => {
  const f = new IDBFactory(),
    g = await initialize(f),
    a = await initialize(f, "A02");
  await g.mutate("g", save("L21"));
  await a.mutate("a", save("L05"));
  const original = IDBObjectStore.prototype.put;
  let writes = 0;
  const spy = t.mock.method(
    IDBObjectStore.prototype,
    "put",
    function (this: IDBObjectStore, ...args: Parameters<typeof original>) {
      if (++writes === 2) throw Error("quota");
      return original.apply(this, args);
    },
  );
  const login = { type: "login" as const, id: "A02" as const };
  await assert.rejects(g.mutate("login", login));
  spy.mock.restore();
  assert.deepEqual((await g.read()).saved, ["L21"]);
  assert.deepEqual((await a.read()).saved, ["L05"]);
  await g.mutate("login", login);
  assert.deepEqual((await g.read()).saved.sort(), ["L05", "L21"]);
});
test("logout stops a queued write and rejects late reads even on return to same account", async () => {
  const db = await initialize(new IDBFactory(), "A01");
  const read = db.read(),
    write = db.mutate("late", save("L05"));
  db.logout();
  await Promise.all([assert.rejects(read), assert.rejects(write)]);
  assert.deepEqual((await db.read()).pending, []);
  await db.mutate("reauth", { type: "login", id: "A01" });
  const state = await db.read();
  assert.deepEqual(state.saved, []);
  assert.equal(state.pending[0].operationId, "late");
  await db.cancel("late");
  await assert.rejects(db.mutate("late", save("L05")));
  assert.deepEqual((await db.read()).saved, []);
});
test("temporary snapshots do not share or mutate the catalog", async () => {
  const a = await initialize(null),
    b = await initialize(null);
  const state = await a.read();
  state.listings.length = 0;
  await a.mutate("op", save("L01"));
  assert.equal((await a.read()).listings.length, 72);
  assert.deepEqual((await b.read()).saved, []);
  await assert.rejects(a.mutate("invalid", { type: "login", id: "A04" } as never));
  await assert.rejects(a.mutate("invalid", save("not-listed")));
});
