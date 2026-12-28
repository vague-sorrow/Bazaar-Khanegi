import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeUsername,
  prepareRegistration,
  validateAuth,
  validCredential,
  verifyCredential,
} from "../../src/domain/local-auth.ts";
test("normalizes local username and rejects invalid user and password", () => {
  assert.equal(normalizeUsername("  My.Home "), "my.home");
  assert.throws(() =>
    validateAuth({
      mode: "login",
      username: "bad user",
      password: "password-123",
    }),
  );
  assert.throws(() =>
    validateAuth({ mode: "login", username: "myhome", password: "short" }),
  );
});
test("registration stores salted PBKDF2 digest and verifies only the correct password", async () => {
  const input = {
    mode: "register",
    username: "MyHome",
    password: "new-only-password",
    displayName: "خانه من",
  } as const;
  const first = await prepareRegistration(input);
  const second = await prepareRegistration(input);
  assert.equal(first.credential.username, "myhome");
  assert.equal(first.account.displayName, input.displayName);
  assert.ok(validCredential(first.credential));
  assert.notEqual(first.credential.salt, second.credential.salt);
  assert.notEqual(first.credential.hash, second.credential.hash);
  assert.equal(await verifyCredential(first.credential, input.password), true);
  assert.equal(
    await verifyCredential(first.credential, "not-the-password"),
    false,
  );
  assert.equal(JSON.stringify(first).includes(input.password), false);
});

import { IDBFactory, IDBObjectStore } from "fake-indexeddb";
import { initialize } from "../../src/storage/market-db.ts";
test("local auth preserves guest saves, isolates accounts, restores identity, rejects bypass and duplicate usernames", async () => {
  const factory = new IDBFactory();
  const guest = await initialize(factory);
  const existing = await initialize(factory, "A01");
  await guest.mutate("guest-save", { type: "save", id: "L01", on: true });
  const id = await guest.authenticate({
    mode: "register",
    username: "HomeMaker",
    password: "local-password-1",
    displayName: "سازنده تازه",
  });
  assert.match(id, /^U-/);
  assert.equal((await guest.read()).account?.displayName, "سازنده تازه");
  assert.deepEqual((await guest.read()).saved, ["L01"]);
  assert.deepEqual((await existing.read()).saved, []);
  assert.ok(!JSON.stringify(await guest.read()).includes("local-password-1"));
  guest.logout();
  assert.deepEqual((await guest.read()).saved, []);
  await assert.rejects(guest.mutate("bypass", { type: "login", id }));
  await assert.rejects(
    guest.authenticate({
      mode: "login",
      username: "homemaker",
      password: "wrong-password",
    }),
  );
  await assert.rejects(
    guest.authenticate({
      mode: "register",
      username: "HOMEMAKER",
      password: "local-password-2",
      displayName: "حساب دوم",
    }),
  );
  const authenticated = await guest.authenticate({
    mode: "login",
    username: "HOMEMAKER",
    password: "local-password-1",
  });
  assert.equal(authenticated, id);
  assert.deepEqual((await guest.read()).saved, ["L01"]);
  const restored = await initialize(factory, id);
  assert.equal((await restored.read()).account?.id, id);
  await restored.mutate("profile", {
    type: "profile",
    id,
    version: 1,
    displayName: "نام تازه",
  });
  assert.equal((await guest.read()).account?.displayName, "نام تازه");
  restored.close();
  guest.close();
  existing.close();
});
test("concurrent signups claim each username once, and registration abort preserves guest", async (t) => {
  const factory = new IDBFactory();
  const a = await initialize(factory);
  const b = await initialize(factory);
  const request = {
    mode: "register",
    username: "same-name",
    password: "local-password",
    displayName: "سازنده",
  } as const;
  const res = await Promise.allSettled([
    a.authenticate(request),
    b.authenticate(request),
  ]);
  assert.equal(res.filter((x) => x.status === "fulfilled").length, 1);
  a.logout();
  b.logout();
  await a.mutate("guest", { type: "save", id: "L05", on: true });
  const original = IDBObjectStore.prototype.put;
  const spy = t.mock.method(
    IDBObjectStore.prototype,
    "put",
    function (this: IDBObjectStore, ...args: Parameters<typeof original>) {
      if (this.name === "market") throw Error("quota");
      return original.apply(this, args);
    },
  );
  const another = { ...request, username: "another-name" };
  await assert.rejects(a.authenticate(another));
  spy.mock.restore();
  assert.deepEqual((await a.read()).saved, ["L05"]);
  await a.authenticate(another);
  assert.deepEqual((await a.read()).saved, ["L05"]);
  a.close();
  b.close();
});
