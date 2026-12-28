import { photoId } from "../domain/photos.ts";
import { text } from "../domain/categories.ts";
import type { AccountId, MarketplaceStore } from "../domain/types.ts";
import {
  prepareRegistration,
  validateAuth,
  verifyCredential,
} from "../domain/local-auth.ts";
import {
  member,
  open,
  initial,
  seedConversations,
  persistent,
  refs,
  reconcile,
  conflict,
  fingerprint,
  type Owner,
  type Transaction,
} from "./records.ts";
import { manage, privateHash } from "./operations.ts";
import { draftMethods } from "./drafts.ts";
export async function initialize(
  factory: IDBFactory | null,
  identity?: AccountId,
): Promise<MarketplaceStore> {
  const db = factory ? await open(factory) : null;
  let memory = db ? null : initial();
  const run: Transaction = db
    ? persistent(db)
    : async (write, fn) => {
        const copy = structuredClone(memory!);
        const result = fn(copy);
        if (write) {
          reconcile(copy, refs(memory!));
          memory = structuredClone(copy);
        }
        return result;
      };
  let owner: Owner = "guest",
    generation = 0,
    authenticating = false;
  try {
    await run("seed", seedConversations);
    if (
      identity &&
      (await run(false, (d) => d.accounts.some((a) => a.id === identity)))
    )
      owner = identity;
  } catch (e) {
    db?.close();
    throw e;
  }
  const store: MarketplaceStore = {
    ...draftMethods(run, () => ({ owner, generation })),
    close() {
      generation++;
      db?.close();
    },
    logout() {
      generation++;
      owner = "guest";
    },
    async authenticate(request) {
      if (!db) throw Error("در حالت موقت ثبت یا ورود حساب محلی ممکن نیست.");
      if (authenticating) throw Error(conflict);
      authenticating = true;
      const current = generation,
        actor = owner;
      const guard = () => {
        if (current !== generation) throw Error(conflict);
      };
      try {
        const input = validateAuth(request);
        const registration =
          input.mode === "register"
            ? await prepareRegistration(input)
            : undefined;
        const credential =
          registration?.credential ??
          (await run(false, (d) =>
            d.credentials?.find((c) => c.username === input.username),
          ));
        if (
          !credential ||
          (!registration &&
            !(await verifyCredential(credential, input.password)))
        )
          throw Error("نام کاربری یا رمز عبور درست نیست.");
        guard();
        await run("auth", (d) => {
          guard();
          if (
            d.pending.some(
              (p) => p.owner === actor && p.action.type === "login",
            )
          )
            throw Error(conflict);
          d.credentials ??= [];
          if (registration) {
            if (d.credentials.some((c) => c.username === credential.username))
              throw Error("این نام کاربری قبلاً ثبت شده است.");
            if (d.accounts.some((a) => a.id === credential.id))
              throw Error(conflict);
            d.credentials.push(credential);
            d.accounts.push(registration.account);
          } else if (
            !d.credentials.some(
              (c) =>
                c.id === credential.id &&
                c.hash === credential.hash &&
                c.salt === credential.salt &&
                c.username === credential.username,
            ) ||
            !d.accounts.some((a) => a.id === credential.id)
          )
            throw Error(conflict);
          if (actor === "guest") {
            const saved = new Set(
              d.saved.filter((s) => s.owner === credential.id).map((s) => s.id),
            );
            d.saved = d.saved.filter(
              (s) => s.owner !== "guest" || !saved.has(s.id),
            );
            for (const s of d.saved)
              if (s.owner === "guest") s.owner = credential.id;
          }
        });
        guard();
        generation++;
        owner = credential.id;
        return credential.id;
      } finally {
        authenticating = false;
      }
    },
    async markSeen(thread, seq) {
      const actor = owner,
        numbers = [...new Set(seq)];
      await run(true, (d) => {
        if (
          actor === "guest" ||
          !d.threads.some((t) => t.id === thread && member(d, t, actor))
        )
          throw Error(conflict);
        for (const n of numbers) {
          if (
            !d.events.some(
              (e) => e.seq === n && e.threadId === thread && e.author !== actor,
            )
          )
            throw Error(conflict);
          if (!d.views.some((v) => v.owner === actor && v.seq === n))
            d.views.push({ owner: actor, seq: n });
        }
      });
    },
    async read() {
      const current = generation;
      const state = await run(false, (d) => {
        const threads = d.threads.filter((t) => member(d, t, owner)),
          events = d.events.filter((e) =>
            threads.some((t) => t.id === e.threadId),
          ),
          buyers = d.accounts.filter((a) =>
            threads.some((t) => t.buyerId === a.id),
          );
        const photos = refs(d, owner);
        for (const b of buyers) if (b.photo) photos.add(b.photo);
        // Public aggregate only: never expose private request contents or identities.
        const activeIds = new Set(
          d.listings.filter((l) => l.status === "active").map((l) => l.id),
        );
        const confirmedOrders = Object.fromEntries(
          [...activeIds].map((id) => [id, 0]),
        );
        for (const card of d.cards) {
          if (
            card.status === "accepted" &&
            activeIds.has(card.snapshot.listingId)
          )
            confirmedOrders[card.snapshot.listingId]++;
        }
        return {
          confirmedOrders,
          cards: d.cards.filter((c) =>
            threads.some((t) => t.id === c.threadId),
          ),
          threads,
          events,
          buyers,
          unread: events
            .filter(
              (e) =>
                e.author !== owner &&
                !d.views.some((v) => v.owner === owner && v.seq === e.seq),
            )
            .map((e) => e.seq),
          choices: d.accounts.map(({ id, displayName, makerId }) => ({
            id,
            displayName,
            makerId,
          })),
          account: d.accounts.find((a) => a.id === owner),
          blocked: d.openRequests
            .filter((r) =>
              d.listings.some(
                (l) =>
                  l.id === r.listingId &&
                  l.makerId === d.accounts.find((a) => a.id === owner)?.makerId,
              ),
            )
            .map((r) => r.listingId),
          blobs: new Map([...photos].map((id) => [id, d.blobs.get(id)!])),
          chatResults: d.receipts
            .filter((r) => r.owner === owner && r.kind && !r.seen)
            .map((r) => ({
              operationId: r.operationId,
              result: r.result,
              target: r.target!,
              kind: r.kind!,
            })),
          unseen: d.receipts
            .filter((r) => !r.kind && r.owner === owner && r.target && !r.seen)
            .map((r) => ({
              operationId: r.operationId,
              target: r.target!,
              result: r.result,
            })),
          drafts: d.drafts.filter((x) => x.owner === owner),
          makers: d.makers,
          listings: d.listings,
          deleted: d.deleted,
          saved: d.saved.filter((s) => s.owner === owner).map((s) => s.id),
          pending: d.pending
            .filter((i) => i.owner === owner)
            .map(({ action, operationId }) => ({ action, operationId })),
        };
      });
      if (current !== generation) throw Error(conflict);
      return state;
    },
    async observe(id) {
      const actor = owner;
      await run(true, (d) => {
        const receipt = d.receipts.find(
          (r) => r.operationId === id && r.owner === actor && r.target,
        );
        if (!receipt) throw Error(conflict);
        receipt.seen = true;
      });
    },
    async cancel(operationId) {
      const actor = owner;
      await run(true, (d) => {
        const i = d.pending.find(
          (x) => x.owner === actor && x.operationId === operationId,
        );
        if (!i) throw Error(conflict);
        d.pending.splice(d.pending.indexOf(i), 1);
        d.receipts.push({
          owner: actor,
          operationId,
          fingerprint: i.fingerprint,
          result: "cancelled",
          version: 1,
          time: new Date().toISOString(),
        });
      });
    },
    async mutate(operationId, input, files = new Map()) {
      if (!text(operationId)) throw Error(conflict);
      const action = structuredClone(input),
        added = new Map(files),
        actor = owner,
        current = generation;
      const chat =
        action.type === "message" ||
        action.type === "request" ||
        action.type === "decision";
      if (chat && added.size) throw Error(conflict);
      const fp =
        action.type === "profile" || chat
          ? await privateHash(action)
          : fingerprint(action);
      for (const [id, b] of added)
        if ((await photoId(b)) !== id) throw Error(conflict);
      if (current !== generation) throw Error(conflict);
      const same = (x: { owner: Owner; operationId: string }) =>
        x.owner === actor && x.operationId === operationId;
      const guard = () => {
        if (current !== generation) throw Error(conflict);
      };
      await run(true, (d) => {
        const previous = d.receipts.find(same) ?? d.pending.find(same);
        if (previous) {
          if (previous.fingerprint !== fp) throw Error(conflict);
          return;
        }
        if (
          d.pending.some(
            (i) =>
              i.owner === actor &&
              i.action.type === action.type &&
              (action.type === "login" || i.action.id === action.id),
          )
        )
          throw Error(conflict);
        if (
          action.type === "save" &&
          !d.listings.some((l) => l.id === action.id) &&
          (action.on ||
            !d.saved.some((s) => s.owner === actor && s.id === action.id))
        )
          throw Error(conflict);
        if (action.type === "profile") {
          const permitted = refs(d, actor);
          for (const id of [action.photo, action.business?.photo])
            if (id !== undefined) {
              const file = added.get(id);
              if (file) d.blobs.set(id, file);
              else if (!permitted.has(id)) throw Error(conflict);
            }
        }
        if (action.type !== "login" && action.type !== "save")
          manage(structuredClone(d), actor, action, new Date().toISOString());
        d.pending.push({ owner: actor, operationId, action, fingerprint: fp });
      });
      guard();
      const result = await run(true, (d) => {
        const receipt = d.receipts.find(same);
        if (receipt) {
          if (receipt.fingerprint !== fp || receipt.result === "cancelled")
            throw Error(conflict);
          return receipt.result;
        }
        const i = d.pending.findIndex(same);
        if (i < 0 || d.pending[i].fingerprint !== fp) throw Error(conflict);
        const time = new Date().toISOString();
        let result: string = action.id;
        if (action.type !== "login" && action.type !== "save")
          result = manage(d, actor, action, time);
        else if (action.type === "login") {
          if (actor === "guest") {
            const existing = new Set(
              d.saved.filter((s) => s.owner === action.id).map((s) => s.id),
            );
            d.saved = d.saved.filter(
              (s) => s.owner !== "guest" || !existing.has(s.id),
            );
            for (const s of d.saved)
              if (s.owner === "guest") s.owner = action.id;
          }
        } else {
          if (action.on && !d.listings.some((l) => l.id === action.id))
            throw Error(conflict);
          d.saved = d.saved.filter(
            (s) => s.owner !== actor || s.id !== action.id,
          );
          if (action.on) d.saved.push({ owner: actor, id: action.id, time });
        }
        d.pending.splice(i, 1);
        d.receipts.push({
          owner: actor,
          operationId,
          fingerprint: fp,
          result,
          target: action.type === "publish" || chat ? action.id : undefined,
          kind: chat ? action.type : undefined,
          time,
          version:
            action.type === "decision"
              ? action.version + 1
              : action.type === "publish"
                ? action.base + 1
                : 1,
        });
        return result;
      });
      guard();
      if (action.type === "login") {
        generation++;
        owner = action.id;
      }
      return result;
    },
  };
  try {
    await store.read();
    return store;
  } catch (e) {
    store.close();
    throw e;
  }
}
