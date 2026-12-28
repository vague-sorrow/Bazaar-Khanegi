import { isOpen, statuses } from "../domain/request.ts";
import type {
  Card,
  ChatAction,
  ChatEvent,
  Thread,
  Action,
  AccountId,
  Draft,
  Pending,
  Catalog,
  Tombstone,
} from "../domain/types.ts";
import { accounts, seed } from "../domain/seed.ts";
import { expansion } from "../domain/seed-expansion.ts";
import { conversationSeed, requestSeed } from "../domain/seed-conversations.ts";
import { text, validListing } from "../domain/categories.ts";
import { checkBudget } from "../domain/photos.ts";
import {
  isLocalId,
  validCredential,
  type LocalCredential,
} from "../domain/local-auth.ts";
export type Owner = AccountId | "guest";
type Intent = Pending & { owner: Owner; fingerprint: string };
export type RecordSet = Catalog & {
  cards: Card[];
  threads: Thread[];
  events: ChatEvent[];
  views: { owner: AccountId; seq: number }[];
  blobs: Map<string, Blob>;
  openRequests: { requestId: string; listingId: string }[];
  drafts: Draft[];
  marker: 2;
  conversationSeedVersion?: 1;
  requestSeedVersion?: 1;
  photoSeedVersion?: 1;
  accounts: typeof accounts;
  credentials?: LocalCredential[];
  deleted: Tombstone[];
  saved: { owner: Owner; id: string; time: string }[];
  pending: Intent[];
  receipts: {
    owner: Owner;
    operationId: string;
    fingerprint: string;
    kind?: ChatAction["type"];
    target?: string;
    seen?: boolean;
    result: string;
    time: string;
    version: number;
  }[];
};
export const initial = (): RecordSet => ({
  ...seed(),
  cards: [],
  threads: [],
  events: [],
  views: [],
  accounts: structuredClone(accounts),
  blobs: new Map(),
  openRequests: [],
  drafts: [],
  marker: 2,
  deleted: [],
  saved: [],
  pending: [],
  receipts: [],
});
export const accountFor = (id: string) => accounts.find((a) => a.id === id);
const ownerOK = (d: RecordSet, id: string) =>
  id === "guest" || d.accounts.some((a) => a.id === id);
const invalid = "داده‌های محلی ناسازگار است. اطلاعات قبلی حفظ شد.";
export const conflict = "این اقدام تغییر کرده است. دوباره بررسی کنید.";
export function refs(d: RecordSet, owner?: Owner) {
  const ids = new Set<string>();
  for (const { owner: o, action: a } of d.pending)
    if ((!owner || owner === o) && a.type === "profile") {
      if (a.photo) ids.add(a.photo);
      if (a.business?.photo) ids.add(a.business.photo);
    }
  for (const x of [
    ...d.makers,
    ...d.accounts.filter((a) => !owner || a.id === owner),
  ])
    if (x.photo) ids.add(x.photo);
  for (const x of [
    ...d.listings,
    ...d.drafts.filter((a) => !owner || a.owner === owner),
  ]) {
    for (const id of x.photos) if (typeof id === "string") ids.add(id);
    if ("makerPhoto" in x && x.makerPhoto) ids.add(x.makerPhoto);
  }
  return ids;
}
export function reconcile(d: RecordSet, previous: Set<string>) {
  const used = refs(d);
  for (const id of previous) if (!used.has(id)) d.blobs.delete(id);
  checkBudget(d.blobs);
  check(d);
}
const hashId = (id: unknown) =>
  typeof id === "string" && /^[a-f0-9]{64}$/.test(id);
function validDraft(d: RecordSet, x: Draft) {
  const owner = d.accounts.find((a) => a.id === x.owner);
  const listing = d.listings.find((l) => l.id === x.listingId);
  return (
    owner &&
    text(x.id) &&
    Number.isSafeInteger(x.draftVersion) &&
    x.draftVersion > 0 &&
    [1, 2, 3].includes(x.step) &&
    Array.isArray(x.photos) &&
    x.photos.length <= 6 &&
    Array.from(x.photos).every(
      (id) =>
        hashId(id) || (typeof id === "number" && listing?.photos.includes(id)),
    ) &&
    (x.makerPhoto === undefined || hashId(x.makerPhoto)) &&
    x.fields &&
    Object.getPrototypeOf(x.fields) === Object.prototype &&
    Object.values(x.fields).every((v) => typeof v === "string") &&
    (x.listingId === undefined
      ? x.baseListingVersion === undefined
      : listing &&
        listing.makerId === owner.makerId &&
        Number.isSafeInteger(x.baseListingVersion) &&
        x.baseListingVersion! > 0)
  );
}
export function member(d: RecordSet, t: Thread, owner: Owner) {
  return (
    t.buyerId === owner ||
    t.makerId === d.accounts.find((a) => a.id === owner)?.makerId
  );
}
function verifyIndex(
  threads: Thread[],
  cards: Card[],
  rows: RecordSet["openRequests"],
) {
  const open = new Set<string>(),
    expected: RecordSet["openRequests"] = [];
  for (const c of cards) {
    const t = threads.find((t) => t.id === c.threadId);
    if (
      !t ||
      !text(c.id) ||
      c.snapshot.buyerId !== t.buyerId ||
      c.snapshot.makerId !== t.makerId ||
      c.snapshot.listingId !== t.listingId ||
      !Object.hasOwn(statuses, c.status)
    )
      throw Error(invalid);
    if (isOpen(c.status)) {
      if (
        open.has(t.id) ||
        !rows.some(
          (r) =>
            r.requestId === c.id &&
            r.listingId === t.listingId &&
            Object.keys(r).length === 2,
        )
      )
        throw Error(invalid);
      open.add(t.id);
      expected.push({ requestId: c.id, listingId: t.listingId });
    }
  }
  if (rows.length !== expected.length) throw Error(invalid);
  return expected;
}
function check(d: RecordSet) {
  verifyIndex(d.threads, d.cards, d.openRequests);
  const ids = new Set([...d.listings, ...d.deleted].map((l) => l.id));
  const makers = new Set(d.makers.map((m) => m.id));
  const credentials = d.credentials ?? [];
  if (
    d.threads.some(
      (t) =>
        !text(t.id) ||
        !d.accounts.some((a) => a.id === t.buyerId) ||
        d.accounts.find((a) => a.id === t.buyerId)?.makerId === t.makerId ||
        ![...d.listings, ...d.deleted].some(
          (l) => l.id === t.listingId && l.makerId === t.makerId,
        ) ||
        !d.events.some((e) => e.threadId === t.id),
    ) ||
    d.cards.some(
      (c) =>
        !d.events.some((e) => e.type === "request" && e.requestId === c.id) ||
        c.version !==
          1 +
            d.events.filter(
              (e) => e.type === "decision" && e.requestId === c.id,
            ).length,
    ) ||
    d.events.some(
      (e, i) =>
        ((e.type !== "message" || e.requestId !== undefined) &&
          !d.cards.some(
            (c) => c.id === e.requestId && c.threadId === e.threadId,
          )) ||
        e.seq !== i + 1 ||
        !d.threads.some((t) => t.id === e.threadId && member(d, t, e.author)),
    ) ||
    d.views.some(
      (v) =>
        !d.events.some(
          (e) =>
            e.seq === v.seq &&
            e.author !== v.owner &&
            d.threads.some((t) => t.id === e.threadId && member(d, t, v.owner)),
        ),
    ) ||
    d.marker !== 2 ||
    !Array.isArray(credentials) ||
    !credentials.every(validCredential) ||
    new Set(credentials.map((c) => c.username)).size !== credentials.length ||
    new Set(credentials.map((c) => c.id)).size !== credentials.length ||
    d.accounts.length !== accounts.length + credentials.length ||
    new Set(d.accounts.map((a) => a.id)).size !== d.accounts.length ||
    !credentials.every((c) =>
      d.accounts.some(
        (a) =>
          a.id === c.id &&
          text(a.displayName) &&
          (!a.makerId || makers.has(a.makerId)),
      ),
    ) ||
    !d.accounts.every(
      (a) =>
        !!accountFor(a.id) ||
        (isLocalId(a.id) && credentials.some((c) => c.id === a.id)),
    ) ||
    !accounts.every((a) =>
      d.accounts.some(
        (x) =>
          x.id === a.id &&
          text(x.displayName) &&
          (!x.makerId || makers.has(x.makerId)) &&
          (a.makerId ? x.makerId === a.makerId : true),
      ),
    ) ||
    new Set(d.accounts.filter((a) => a.makerId).map((a) => a.makerId)).size !==
      d.accounts.filter((a) => a.makerId).length ||
    !d.drafts.every((x) => validDraft(d, x)) ||
    [...d.makers, ...d.accounts].some(
      (x) => x.photo !== undefined && !hashId(x.photo),
    ) ||
    [...refs(d)].some(
      (id) =>
        !hashId(id) ||
        !(d.blobs.get(id) instanceof Blob) ||
        !["image/webp", "image/png"].includes(d.blobs.get(id)!.type),
    ) ||
    !d.openRequests.every(
      (r) => text(r.requestId) && d.listings.some((l) => l.id === r.listingId),
    ) ||
    ids.size !== d.listings.length + d.deleted.length ||
    makers.size !== d.makers.length ||
    !d.makers.every(
      (m) => [m.name, m.city, m.id].every(text) && typeof m.bio === "string",
    ) ||
    !d.listings.every((l) => validListing(l) && makers.has(l.makerId)) ||
    !d.deleted.every(
      (l) =>
        text(l.id) &&
        makers.has(l.makerId) &&
        l.status === "deleted" &&
        Number.isInteger(l.version) &&
        text(l.deletedAt) &&
        Object.keys(l).length === 5,
    ) ||
    !d.saved.every(
      (s) => ownerOK(d, s.owner) && ids.has(s.id) && text(s.time),
    ) ||
    !d.pending.every(
      (i) =>
        ownerOK(d, i.owner) &&
        text(i.operationId) &&
        (["profile", "message", "request", "decision"].includes(i.action.type)
          ? /^[a-f0-9]{64}$/.test(i.fingerprint)
          : fingerprint(i.action) === i.fingerprint),
    ) ||
    !d.receipts.every(
      (r) =>
        ownerOK(d, r.owner) &&
        text(r.operationId) &&
        text(r.fingerprint) &&
        text(r.result),
    )
  )
    throw Error(invalid);
}
export function fingerprint(a: Action) {
  if (a.type === "save" && text(a.id) && typeof a.on === "boolean")
    return JSON.stringify([a.type, a.id, a.on]);
  if (a.type === "login" && accountFor(a.id))
    return JSON.stringify([a.type, a.id]);
  if (
    a.type === "publish" &&
    text(a.id) &&
    Number.isSafeInteger(a.version) &&
    Number.isSafeInteger(a.base) &&
    typeof a.first === "boolean"
  )
    return JSON.stringify([a.type, a.id, a.version, a.base, a.first]);
  if ("version" in a && text(a.id) && Number.isSafeInteger(a.version)) {
    if (a.type === "discard") return JSON.stringify([a.type, a.id, a.version]);
    if (a.type === "status" && ["active", "unavailable"].includes(a.status))
      return JSON.stringify([a.type, a.id, a.version, a.status]);
    if (
      a.type === "delete" &&
      typeof a.draftId === "string" &&
      Number.isSafeInteger(a.draftVersion)
    )
      return JSON.stringify([
        a.type,
        a.id,
        a.version,
        a.draftId,
        a.draftVersion,
      ]);
  }
  throw Error(conflict);
}
type MarketCore = Pick<
  RecordSet,
  "makers" | "listings" | "accounts" | "deleted"
> & { marker: number };
function extendSeed(d: MarketCore) {
  if (d.marker !== 1) throw Error(invalid);
  const extra = expansion();
  const occupied = new Set([...d.listings, ...d.deleted].map((l) => l.id));
  for (const maker of extra.makers) {
    const existing = d.makers.find((m) => m.id === maker.id);
    if (
      existing &&
      (existing.name !== maker.name || existing.city !== maker.city)
    )
      throw Error(invalid);
    if (!existing) d.makers.push(maker);
  }
  for (const listing of extra.listings) {
    if (!occupied.has(listing.id)) d.listings.push(listing);
  }
  for (const account of accounts.slice(3)) {
    if (!d.accounts.some((a) => a.id === account.id))
      d.accounts.push({ ...account });
  }
  if (
    d.accounts.length !== accounts.length ||
    !accounts.every((a) =>
      d.accounts.some(
        (x) => x.id === a.id && (!a.makerId || x.makerId === a.makerId),
      ),
    )
  )
    throw Error(invalid);
  d.marker = 2;
}
export function open(factory: IDBFactory) {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = factory.open("marketplace", 4);
    let blocked = false;
    req.onblocked = () => {
      blocked = true;
      reject(Error("تب قدیمی را ببندید و دوباره تلاش کنید"));
    };
    req.onerror = () => reject(req.error);
    req.onupgradeneeded = (event) => {
      if (blocked) {
        req.transaction?.abort();
        return;
      }
      const db = req.result;
      if (!db.objectStoreNames.contains("threads"))
        db.createObjectStore("threads", { keyPath: "id" }).createIndex(
          "pair",
          ["buyerId", "listingId"],
          { unique: true },
        );
      if (!db.objectStoreNames.contains("events"))
        db.createObjectStore("events", { keyPath: "seq" });
      if (!db.objectStoreNames.contains("views"))
        db.createObjectStore("views", { keyPath: ["owner", "seq"] });
      if (!db.objectStoreNames.contains("cards"))
        db.createObjectStore("cards", { keyPath: "id" });
      if (event.oldVersion >= 2) {
        const tx = req.transaction!;
        const market = tx.objectStore("market"),
          old = market.get(1);
        old.onsuccess = () => {
          try {
            const core = old.result;
            extendSeed(core);
            market.put(core, 1);
          } catch {
            tx.abort();
          }
        };
        if (event.oldVersion === 3) return;
      }
      if (event.oldVersion === 2) {
        const tx = req.transaction!;
        if (!db.objectStoreNames.contains("openRequests")) {
          tx.abort();
          return;
        }
        const threads = tx.objectStore("threads").getAll(),
          cards = tx.objectStore("cards").getAll(),
          index = tx.objectStore("openRequests"),
          rows = index.getAll();
        rows.onsuccess = () => {
          try {
            const expected = verifyIndex(
              threads.result,
              cards.result,
              rows.result,
            );
            if (cards.result.length) {
              index.clear();
              for (const row of expected) index.add(row);
            }
          } catch {
            tx.abort();
          }
        };
        return;
      }
      const operations = db.createObjectStore("operations");
      db.createObjectStore("blobs");
      db.createObjectStore("drafts", { keyPath: "id" }).createIndex(
        "editing",
        ["owner", "listingId"],
        { unique: true },
      );
      db.createObjectStore("openRequests", { keyPath: "requestId" });
      if (event.oldVersion === 0) {
        const {
          pending,
          receipts,
          drafts,
          blobs,
          openRequests,
          threads,
          events,
          views,
          cards,
          ...market
        } = initial();
        db.createObjectStore("market").add(market, 1);
        operations.add({ pending, receipts }, 1);
      } else {
        const market = req.transaction!.objectStore("market"),
          old = market.get(1);
        old.onsuccess = () => {
          try {
            const d = {
              cards: [],
              threads: [],
              events: [],
              views: [],
              blobs: new Map(),
              openRequests: [],
              drafts: [],
              accounts: structuredClone(accounts),
              ...old.result,
            };
            extendSeed(d);
            check(d);
            const {
              pending,
              receipts,
              drafts,
              blobs,
              openRequests,
              threads,
              events,
              views,
              cards,
              ...core
            } = d;
            operations.add({ pending, receipts }, 1);
            market.put(core, 1);
          } catch {
            req.transaction!.abort();
          }
        };
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      if (blocked) {
        db.close();
        return;
      }
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}
export function seedConversations(d: RecordSet) {
  if (d.photoSeedVersion !== 1) {
    for (const l of d.listings) {
      const n = /^L(\d+)$/.exec(l.id);
      const k = n ? Number(n[1]) : -1;
      if (k >= 37 && k <= 72) {
        const i = Math.floor((k - 37) / 4);
        if (
          l.version === 1 &&
          l.makerId === "M" + (10 + i) &&
          l.photos.length === 1 &&
          l.photos[0] === i
        )
          l.photos = [i + 9];
      }
    }
    d.photoSeedVersion = 1;
  }
  if (d.conversationSeedVersion !== 1) {
    const rows = conversationSeed(d);
    d.threads.push(...rows.threads);
    d.events.push(...rows.events);
    d.views.push(...rows.views);
    d.conversationSeedVersion = 1;
  }
  if (d.requestSeedVersion !== 1) {
    const rows = requestSeed(d);
    d.cards.push(...rows.cards);
    d.events.push(...rows.events);
    d.openRequests.push(...rows.openRequests);
    d.requestSeedVersion = 1;
  }
}
export type Transaction = <T>(
  write: boolean | "draft" | "auth" | "seed",
  fn: (d: RecordSet) => T,
) => Promise<T>;
export function persistent(db: IDBDatabase): Transaction {
  return (write, fn) =>
    new Promise((resolve, reject) => {
      const tx = db.transaction(
        [
          "market",
          "operations",
          "drafts",
          "blobs",
          "cards",
          "events",
          "views",
          "threads",
          "openRequests",
        ],
        write ? "readwrite" : "readonly",
      );
      const store = tx.objectStore("market"),
        request = store.get(1),
        ops = tx.objectStore("operations"),
        journal = ops.get(1),
        drafts = tx.objectStore("drafts"),
        copies = drafts.getAll(),
        files = tx.objectStore("blobs"),
        keys = files.getAllKeys(),
        values = files.getAll(),
        cardStore = tx.objectStore("cards"),
        cardRows = cardStore.getAll(),
        eventStore = tx.objectStore("events"),
        eventRows = eventStore.getAll(),
        viewStore = tx.objectStore("views"),
        viewRows = viewStore.getAll(),
        threadsStore = tx.objectStore("threads"),
        threadRows = threadsStore.getAll(),
        requests = tx.objectStore("openRequests").getAll();
      let finish: () => void;
      tx.oncomplete = () => finish();
      tx.onabort = () => reject(tx.error ?? Error(invalid));
      requests.onsuccess = () => {
        try {
          const d: RecordSet = {
            ...request.result,
            ...journal.result,
            cards: cardRows.result,
            events: eventRows.result,
            views: viewRows.result,
            threads: threadRows.result,
            drafts: copies.result,
            openRequests: requests.result,
            blobs: new Map(
              keys.result.map((k, i) => [String(k), values.result[i]]),
            ),
          };
          check(d);
          const previous = refs(d),
            oldCards = new Map(d.cards.map((c) => [c.id, c.version])),
            guards = new Set(d.openRequests.map((r) => r.requestId)),
            threadCount = d.threads.length,
            eventCount = d.events.length,
            viewCount = d.views.length,
            before = d.receipts.length,
            versions = new Map(d.drafts.map((x) => [x.id, x.draftVersion]));
          const result = fn(d);
          if (
            write &&
            !(
              write === "seed" &&
              request.result.conversationSeedVersion === 1 &&
              request.result.photoSeedVersion === 1 &&
              request.result.requestSeedVersion === 1
            )
          ) {
            reconcile(d, previous);
            const existing = new Set(keys.result.map(String));
            for (const [id, blob] of d.blobs)
              if (!existing.delete(id)) files.add(blob, id);
            for (const id of existing) files.delete(id);
            for (const draft of d.drafts) {
              if (versions.get(draft.id) !== draft.draftVersion)
                drafts.put(draft);
              versions.delete(draft.id);
            }
            for (const id of versions.keys()) drafts.delete(id);
            const {
              pending,
              receipts,
              drafts: unused,
              blobs,
              openRequests,
              threads,
              events,
              views,
              cards,
              ...core
            } = d;
            for (const c of cards)
              if (oldCards.get(c.id) !== c.version)
                cardStore.put(c, cardStore.keyPath === null ? c.id : undefined);
            const index = tx.objectStore("openRequests");
            for (const r of openRequests)
              if (!guards.delete(r.requestId))
                index.add(r, index.keyPath === null ? r.requestId : undefined);
            for (const id of guards) index.delete(id);
            for (const t of threads.slice(threadCount))
              threadsStore.add(
                t,
                threadsStore.keyPath === null ? t.id : undefined,
              );
            for (const e of events.slice(eventCount))
              eventStore.add(
                e,
                eventStore.keyPath === null ? e.seq : undefined,
              );
            for (const v of views.slice(viewCount))
              viewStore.add(
                v,
                viewStore.keyPath === null ? [v.owner, v.seq] : undefined,
              );
            if (write === true) ops.put({ pending, receipts }, 1);
            if (
              write === "auth" ||
              write === "seed" ||
              (receipts.length !== before && eventCount === events.length)
            )
              store.put(core, 1);
          }
          finish = () => resolve(result);
        } catch (e) {
          tx.abort();
          reject(e);
        }
      };
    });
}
