"use client";
import NextLink from "next/link";
import { BrandWordmark } from "@/components/brand-wordmark";
import { createPortal } from "react-dom";
import {
  usePathname,
  useRouter as useNextRouter,
  useSearchParams,
} from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
} from "react";

const navigationEvent = "market:navigation-start";
export function beginNavigation(href?: string) {
  if (typeof window === "undefined") return;
  if (href) {
    try {
      const target = new URL(href, window.location.href);
      if (
        target.origin !== window.location.origin ||
        (target.pathname === location.pathname &&
          target.search === location.search)
      )
        return;
    } catch {
      return;
    }
  }
  window.dispatchEvent(new Event(navigationEvent));
}
export default function MarketLink({
  onNavigate,
  ...props
}: ComponentProps<typeof NextLink>) {
  return (
    <NextLink
      {...props}
      onNavigate={(event) => {
        let cancelled = false;
        onNavigate?.({
          preventDefault: () => {
            cancelled = true;
            event.preventDefault();
          },
        });
        if (!cancelled)
          beginNavigation(
            typeof props.href === "string"
              ? props.href
              : props.href.pathname || undefined,
          );
      }}
    />
  );
}
export function useMarketRouter() {
  const router = useNextRouter();
  return useMemo(
    () => ({
      ...router,
      push: (...args: Parameters<typeof router.push>) => {
        beginNavigation(args[0]);
        router.push(...args);
      },
      replace: (...args: Parameters<typeof router.replace>) => {
        beginNavigation(args[0]);
        router.replace(...args);
      },
      back: () => {
        beginNavigation();
        router.back();
      },
      forward: () => {
        beginNavigation();
        router.forward();
      },
    }),
    [router],
  );
}
export function useDelayedActive(active: boolean, delay = 180) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!active) {
      setShown(false);
      return;
    }
    const timer = window.setTimeout(() => setShown(true), delay);
    return () => window.clearTimeout(timer);
  }, [active, delay]);
  return active && shown;
}
export function Spinner() {
  return <span className="market-spinner" aria-hidden="true" />;
}
export function LoadingCard({ label }: { label: string }) {
  return (
    <div className="market-initial-card">
      <span className="market-loader-emblem" aria-hidden="true">
        <span className="market-loader-orbit" />
        <img src="/brand-mark.svg" width="50" height="50" alt="" />
      </span>
      <strong><BrandWordmark /></strong>
      <span className="market-loader-copy">{label}</span>
      <span className="market-loader-dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </div>
  );
}
export function ActivityFeedback({
  active,
  label,
}: {
  active: boolean;
  label: string;
}) {
  const visible = useDelayedActive(active);
  return visible
    ? createPortal(
        <div
          className="market-activity-feedback market-loader-overlay"
          role="status"
          aria-label={label}
        >
          <LoadingCard label={label} />
        </div>,
        document.body,
      )
    : null;
}
export function RouteFeedback() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [pending, setPending] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const visible = useDelayedActive(pending);
  useEffect(() => {
    const start = () => {
      setPending(true);
      if (timeout.current) clearTimeout(timeout.current);
      // A cancelled or superseded navigation must not leave a permanent loader.
      timeout.current = setTimeout(() => setPending(false), 8000);
    };
    window.addEventListener(navigationEvent, start);
    window.addEventListener("popstate", start);
    return () => {
      window.removeEventListener(navigationEvent, start);
      window.removeEventListener("popstate", start);
      if (timeout.current) clearTimeout(timeout.current);
    };
  }, []);
  useEffect(() => {
    setPending(false);
    if (timeout.current) clearTimeout(timeout.current);
    timeout.current = null;
  }, [pathname, search]);
  return visible
    ? createPortal(
        <div
          className="market-route-progress market-loader-overlay"
          role="status"
          aria-label="در حال باز کردن صفحه"
        >
          <LoadingCard label="در حال باز کردن صفحه…" />
        </div>,
        document.body,
      )
    : null;
}
