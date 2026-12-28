"use client";
import { useEffect, useLayoutEffect, useState, useRef } from "react";
const KEY = "market.listingViews.v1";
const PREFIX = "market.listingView.event.";
const CHANGED = "market.listingViews.changed";
type Counts = Record<string, number>;
const validId = (id: unknown): id is string =>
  typeof id === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(id);

function read(): Counts {
  const counts: Counts = Object.create(null);
  try {
    // Preserve counters recorded by the earlier version.
    let legacy: unknown;
    try {
      legacy = JSON.parse(localStorage.getItem(KEY) || "{}");
    } catch {}
    if (legacy && typeof legacy === "object" && !Array.isArray(legacy)) {
      for (const [id, n] of Object.entries(legacy)) {
        if (
          validId(id) &&
          typeof n === "number" &&
          Number.isSafeInteger(n) &&
          n > 0
        )
          counts[id] = n;
      }
    }
    // Append-only records contain a public listing id and random event key only.
    // Separate keys make simultaneous tabs safe without a read/modify/write race.
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(PREFIX)) continue;
      const id = localStorage.getItem(key);
      if (validId(id))
        counts[id] = Math.min(Number.MAX_SAFE_INTEGER, (counts[id] || 0) + 1);
    }
  } catch {}
  return counts;
}
export function useListingViews(temporary: boolean) {
  const [counts, setCounts] = useState<Counts>({});
  useEffect(() => {
    if (temporary) {
      setCounts({});
      return;
    }
    const refresh = () => setCounts(read());
    refresh();
    const change = (e: StorageEvent) => {
      if (e.key === KEY || e.key === null || e.key.startsWith(PREFIX))
        refresh();
    };
    window.addEventListener("storage", change);
    window.addEventListener("focus", refresh);
    window.addEventListener(CHANGED, refresh);
    return () => {
      window.removeEventListener("storage", change);
      window.removeEventListener("focus", refresh);
      window.removeEventListener(CHANGED, refresh);
    };
  }, [temporary]);
  return counts;
}
export function useRecordListingView(
  id: string | undefined,
  temporary: boolean,
) {
  const last = useRef<string | undefined>(undefined);
  // Recording before paint guarantees that a visible detail visit is not lost on rapid navigation.
  useLayoutEffect(() => {
    if (temporary || !validId(id)) {
      last.current = undefined;
      return;
    }
    if (id === last.current) return;
    last.current = id;
    try {
      const event =
        typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : Array.from(crypto.getRandomValues(new Uint8Array(16)), (v) =>
              v.toString(16).padStart(2, "0"),
            ).join("");
      localStorage.setItem(PREFIX + event, id);
      window.dispatchEvent(new Event(CHANGED));
    } catch {}
  }, [id, temporary]);
}
