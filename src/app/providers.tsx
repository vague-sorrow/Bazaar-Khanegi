"use client";
import { createContext, useContext, useEffect, useState, useRef } from "react";
import { usePathname } from "next/navigation";
import { ActivityFeedback, LoadingCard } from "@/components/navigation-feedback";
import { MarketNotice, type NoticeTone } from "@/components/market-notice";
import { initialize } from "@/storage/market-db";
import type {
  MarketState,
  MarketplaceStore,
  AccountId,
  Action,
} from "@/domain/types";
import { accounts } from "@/domain/seed";
import {
  isLocalId,
  type LocalAuthRequest,
  type LocalAccountId,
} from "@/domain/local-auth";
type Value = {
  data: MarketState;
  drafts: Pick<MarketplaceStore, "edit" | "saveDraft" | "observe">;
  markSeen: MarketplaceStore["markSeen"];
  temporary: boolean;
  uncertain: boolean;
  busy: boolean;
  act: (
    action: Action,
    id?: string,
    files?: Map<string, Blob>,
  ) => Promise<boolean>;
  authenticate: (request: LocalAuthRequest) => Promise<LocalAccountId>;
  cancel: (id: string, action: Action) => void;
  logout: () => void;
};
const Market = createContext<Value | null>(null);
export const useMarket = () => useContext(Market)!;
export function Loading() {
  return (
    <main role="status" className="market-initial-loading">
      <LoadingCard label="در حال خواندن اطلاعات…"/>
    </main>
  );
}
const key = "market.account";
export function Provider({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [data, set] = useState<MarketState>(),
    [error, fail] = useState(""),
    [temporary, temp] = useState(false),
    [attempt, retry] = useState(0),
    [volatile, warn] = useState(false),
    [busy, lock] = useState(false),
    [status, setStatus] = useState(""),
    [noticeTone, setNoticeTone] = useState<NoticeTone>("success");
  function announce(text: string, tone: NoticeTone = "success") {
    setNoticeTone(tone);
    setStatus(text);
  }
  useEffect(() => {
    if (!status) return;
    const timer = window.setTimeout(() => setStatus(""), noticeTone === "error" ? 6000 : 3000);
    return () => window.clearTimeout(timer);
  }, [status, noticeTone]);
  const store = useRef<MarketplaceStore | null>(null),
    channel = useRef<BroadcastChannel | null>(null),
    epoch = useRef(0),
    revision = useRef(0),
    writing = useRef(false);
  async function refresh() {
    const db = store.current;
    if (!db) return;
    const n = ++revision.current;
    try {
      const state = await db.read();
      if (n === revision.current) {
        set(state);
        fail("");
        return true;
      }
    } catch {
      if (n === revision.current)
        fail("خواندن اطلاعات ممکن نشد. نتیجه هنوز مشخص نیست.");
    }
  }
  useEffect(() => {
    let closed = false;
    async function start() {
      fail("");
      let identity: AccountId | undefined;
      if (!temporary)
        try {
          const previous = sessionStorage.getItem(key);
          identity = isLocalId(previous)
            ? previous
            : accounts.find((a) => a.id === previous)?.id;
        } catch {
          warn(true);
        }
      try {
        if (!temporary && !window.indexedDB) throw Error();
        const db = await initialize(
          temporary ? null : window.indexedDB,
          identity,
        );
        if (closed) {
          db.close();
          return;
        }
        store.current = db;
        if (!temporary && "BroadcastChannel" in window)
          try {
            channel.current = new BroadcastChannel("market.changed");
            channel.current.onmessage = () => {
              if (!writing.current) void refresh();
            };
          } catch {}
        await refresh();
      } catch {
        if (!closed)
          fail(
            "باز کردن پایگاه محلی ممکن نشد. فضای مرورگر را بررسی کنید و تب‌های قدیمی را ببندید. داده‌ها پاک نشده‌اند.",
          );
      }
    }
    function focus() {
      if (!writing.current) void refresh();
    }
    function hide(e: PageTransitionEvent) {
      if (e.persisted) document.body.hidden = true;
    }
    function show(e: PageTransitionEvent) {
      if (e.persisted) location.reload();
    }
    void start();
    window.addEventListener("popstate", focus);
    window.addEventListener("focus", focus);
    window.addEventListener("pageshow", show);
    window.addEventListener("pagehide", hide);
    return () => {
      closed = true;
      revision.current++;
      epoch.current++;
      store.current?.close();
      store.current = null;
      channel.current?.close();
      channel.current = null;
      window.removeEventListener("popstate", focus);
      window.removeEventListener("focus", focus);
      window.removeEventListener("pageshow", show);
      window.removeEventListener("pagehide", hide);
    };
  }, [temporary, attempt]);
  function remember(id?: AccountId) {
    if (!temporary)
      try {
        if (id) sessionStorage.setItem(key, id);
        else sessionStorage.removeItem(key);
      } catch {
        warn(true);
      }
  }
  async function act(
    action: Action,
    id?: string,
    files?: Map<string, Blob>,
    cancel = false,
  ) {
    const db = store.current;
    if (!db || writing.current || error || ticket !== epoch.current)
      return false;
    writing.current = true;
    lock(true);
    announce("");
    let n = epoch.current;
    revision.current++;
    try {
      if (cancel && id) await db.cancel(id);
      else await db.mutate(id ?? crypto.randomUUID(), action, files);
      if (n !== epoch.current) return false;
      if (!cancel && action.type === "login") {
        set(undefined);
        n = ++epoch.current;
        remember(action.id);
      }
      channel.current?.postMessage("changed");
      if (!(await refresh())) return false;
      if (n !== epoch.current) return false;
      announce(
        cancel
          ? "اقدام لغو شد"
          : action.type === "login"
            ? "حساب انتخاب شد"
            : action.type !== "save"
              ? "تغییرات ثبت شد"
              : action.on
                ? "آگهی ذخیره شد"
                : "از ذخیره‌ها حذف شد",
      );
      return true;
    } catch (e) {
      if (n === epoch.current) {
        await refresh();
        if (n === epoch.current)
          announce(
            e instanceof Error && /[آ-ی]/.test(e.message)
              ? e.message
              : "ذخیره انجام نشد. عکس‌ها را کم‌حجم‌تر کنید یا فضای مرورگر را بررسی کنید",
            "error",
          );
      }
      return false;
    } finally {
      if (n === epoch.current) {
        writing.current = false;
        lock(false);
      }
    }
  }
  async function authenticate(request: LocalAuthRequest) {
    const db = store.current;
    if (
      !db ||
      temporary ||
      writing.current ||
      error ||
      ticket !== epoch.current
    )
      throw Error("حساب محلی اکنون در دسترس نیست. دوباره تلاش کنید.");
    writing.current = true;
    lock(true);
    announce("");
    let n = epoch.current;
    revision.current++;
    try {
      const id = await db.authenticate(request);
      if (n !== epoch.current)
        throw Error("حساب تغییر کرده است. دوباره تلاش کنید.");
      set(undefined);
      n = ++epoch.current;
      remember(id);
      channel.current?.postMessage("changed");
      if (!(await refresh()) || n !== epoch.current)
        throw Error("وضعیت حساب هنوز مشخص نیست. دوباره وارد شوید.");
      announce(
        request.mode === "register" ? "حساب شما ساخته شد" : "وارد حساب شدید",
      );
      return id;
    } finally {
      if (n === epoch.current) {
        writing.current = false;
        lock(false);
      }
    }
  }
  function logout() {
    epoch.current++;
    writing.current = false;
    lock(false);
    set(undefined);
    store.current?.logout();
    remember();
    announce("از حساب خارج شدید", "info");
    void refresh();
  }
  if (!data)
    return error ? (
      <main role="alert">
        دسترسی به اطلاعات<p>{error}</p>
        <button onClick={() => retry(attempt + 1)}>تلاش دوباره</button>
        {!store.current && (
          <button onClick={() => temp(true)}>ادامه در حالت موقت</button>
        )}
      </main>
    ) : (
      <Loading />
    );
  const ticket = epoch.current;
  async function update<T>(fn: (db: MarketplaceStore) => Promise<T>) {
    const db = store.current;
    if (!db || ticket !== epoch.current || error)
      throw Error("نتیجه هنوز مشخص نیست");
    try {
      const result = await fn(db);
      if (ticket !== epoch.current) throw Error();
      channel.current?.postMessage("changed");
      await refresh();
      if (ticket !== epoch.current) throw Error();
      return result;
    } catch (e) {
      if (ticket === epoch.current) await refresh();
      throw e;
    }
  }
  const drafts = {
    edit: (id: string) => update((db) => db.edit(id)),
    observe: (id: string) => update((db) => db.observe(id)),
    saveDraft: (...args: Parameters<MarketplaceStore["saveDraft"]>) =>
      update((db) => db.saveDraft(...args)),
  };
  return (
    <Market.Provider
      value={{
        data,
        drafts,
        markSeen: async (thread, ids) => {
          if (
            ticket !== epoch.current ||
            !store.current ||
            writing.current ||
            error
          )
            return;
          await store.current.markSeen(thread, ids);
          if (ticket === epoch.current) {
            channel.current?.postMessage("changed");
            if (!writing.current) await refresh();
          }
        },
        temporary,
        uncertain: !!error,
        busy: busy || !!error,
        act,
        authenticate,
        logout,
        cancel: (id, a) => act(a, id, undefined, true),
      }}
    >
      {temporary && (
        <aside role="alert">
          حالت موقت · تغییرات با بازخوانی از دست می‌روند.
        </aside>
      )}
      {volatile && (
        <aside role="alert">
          انتخاب حساب پس از بازخوانی ممکن است از دست برود.
        </aside>
      )}
      {error && (
        <aside role="alert">
          {error}
          <button onClick={refresh}>بررسی دوباره</button>
        </aside>
      )}
      {!busy &&
        !error &&
        data.pending
          .filter((p) => path !== "/login/" || p.action.type !== "login")
          .map((p) => (
            <aside key={p.operationId}>
              اقدام ناتمام {p.action.id}
              <button onClick={() => act(p.action, p.operationId)}>
                تلاش دوباره
              </button>
              <button
                onClick={() => act(p.action, p.operationId, undefined, true)}
              >
                لغو اقدام
              </button>
            </aside>
          ))}
      <MarketNotice text={status} tone={noticeTone} />
      <ActivityFeedback active={busy && !error} label="در حال انجام عملیات…"/>
      {children}
    </Market.Provider>
  );
}

