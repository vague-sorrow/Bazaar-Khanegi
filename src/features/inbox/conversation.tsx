"use client";
import { useEffect, useRef, useState } from "react";
import { useMarketRouter as useRouter } from "@/components/navigation-feedback";
import Link from "@/components/navigation-feedback";
import { useMarket } from "@/app/providers";
import { SendHorizontal, MessageCircle, PackageCheck, ChevronLeft } from "lucide-react";
import { Photo } from "@/components/photo";
import type { Thread } from "@/domain/types";
import { isOpen } from "@/domain/request";
import { activity, cardUrl } from "./shared";
import { RequestCard } from "./card";
function useRead(thread: string | undefined, ids: number[]) {
  const { markSeen, busy } = useMarket(),
    key = ids.join(",");
  useEffect(() => {
    if (!thread || busy || !key) return;
    let frame = 0,
      writing = false;
    function check() {
      if (
        writing ||
        !document.hasFocus() ||
        document.visibilityState !== "visible" ||
        document.querySelector("dialog[open]")
      )
        return;
      const top =
        document.querySelector("header")?.getBoundingClientRect().bottom || 0;
      const nav = document.querySelector(".mobile")?.getBoundingClientRect();
      const bottom = nav?.height ? Math.min(innerHeight, nav.top) : innerHeight;
      const visible = ids.filter((n) => {
        const box = document
          .getElementById("event-" + n)
          ?.getBoundingClientRect();
        return box && box.top < bottom && box.bottom > top;
      });
      if (visible.length) {
        writing = true;
        void markSeen(thread!, visible)
          .catch(() => {})
          .finally(() => {
            writing = false;
          });
      }
    }
    function schedule() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(check);
    }
    schedule();
    const events = ["focus", "scroll", "resize", "visibilitychange", "focusin"];
    events.forEach((e) => window.addEventListener(e, schedule, true));
    return () => {
      cancelAnimationFrame(frame);
      events.forEach((e) => window.removeEventListener(e, schedule, true));
    };
  }, [thread, key, busy]);
}
export function Conversation({
  thread: t,
  listingId,
  request,
}: {
  thread?: Thread;
  listingId: string;
  request: string | null;
}) {
  const { data, act, busy, drafts } = useMarket(),
    router = useRouter(),
    account = data.account!;
  const l = data.listings.find((l) => l.id === listingId),
    maker = data.makers.find((m) => m.id === (t?.makerId ?? l!.makerId))!;
  const events = data.events.filter((e) => e.threadId === t?.id),
    cards = data.cards.filter((c) => c.threadId === t?.id),
    open = cards.find((c) => isOpen(c.status));
  const [body, set] = useState(""),
    [ref, link] = useState<string>(),
    input = useRef<HTMLTextAreaElement>(null);
  const pending = data.pending.find(
    (p) =>
      p.action.type === "message" &&
      (p.action.id === t?.id || p.action.id === listingId),
  );
  const results = data.chatResults.filter(
    (r) => r.result === t?.id || cards.some((c) => c.id === r.result),
  );
  const sending = useRef<string>(undefined);
  const sent = results.find((r) => r.operationId === sending.current);
  useEffect(() => {
    if (sent) {
      set("");
      link(undefined);
    }
  }, [sent?.operationId]);
  const resultKey = results.map((r) => r.operationId).join();
  useEffect(() => {
    if (!t) return;
    if (!request && location.search.includes("listing="))
      router.replace("/inbox/?thread=" + t.id, { scroll: false });
    if (request) {
      const card = document.getElementById("card-" + request);
      card?.focus({ preventScroll: true });
      card?.scrollIntoView({ block: "center" });
    } else if (events.length)
      document
        .getElementById("event-" + events.at(-1)!.seq)
        ?.scrollIntoView({ block: "end" });
  }, [t?.id, request]);
  useEffect(() => {
    if (!resultKey || busy) return;
    void (async () => {
      for (const r of results) await drafts.observe(r.operationId);
    })().catch(() => {});
  }, [resultKey, busy]);
  useRead(
    t?.id,
    events.filter((e) => data.unread.includes(e.seq)).map((e) => e.seq),
  );
  const buyer = !t || t.buyerId === account.id;
  return (
    <>
      <div className="entry headProduct conversation-context">
        <div className="conversation-product">
          {l ? (
            <Photo photo={l.photos[0]} listingId={l.id} small width="56" height="56" alt="" />
          ) : (
            <span className="conversation-product-placeholder" aria-label="بدون تصویر">
              <PackageCheck size={22} aria-hidden="true" />
            </span>
          )}
          <div className="conversation-identity">
            <span className="conversation-label">محصول مورد گفت‌وگو</span>
            <h2>
              {l ? (
                <Link className="conversation-product-link" href={"/listing/?id=" + l.id}>
                  <span>{l.title}</span><ChevronLeft size={16} aria-hidden="true" />
                </Link>
              ) : (
                <span>{t!.title}</span>
              )}
            </h2>
            {!l && <small className="conversation-availability">آگهی حذف شده است</small>}
            {l?.status === "unavailable" && <small className="conversation-availability">موقتاً ناموجود</small>}
          </div>
        </div>
        {open ? (
          <Link className="btn section-link conversation-order" href={cardUrl(open)}>
            <PackageCheck size={18} aria-hidden="true" />
            {buyer ? "مشاهده درخواست باز" : "بررسی درخواست دریافتی"}
          </Link>
        ) : (
          buyer &&
          l?.status === "active" && (
            <Link
              className="btn section-link conversation-order"
              href={"/request/?listing=" + l.id}
            >
              <PackageCheck size={18} aria-hidden="true" />
              {cards.length ? "درخواست جدید" : "درخواست سفارش"}
            </Link>
          )
        )}
      </div>
      <div className="timeline">
        {!events.length && (
          <div className="chat-start">
            <MessageCircle size={30} aria-hidden="true" />
            <strong>گفت‌وگو را شروع کنید</strong>
            <p>اولین پیام را بنویسید یا درخواست سفارش بدهید.</p>
          </div>
        )}
        {events.map((e, i) => {
          const card = cards.find((c) => c.id === e.requestId),
            date = new Date(e.time);
          return (
            <div key={e.seq}>
              {(!i ||
                new Date(events[i - 1].time).toDateString() !==
                  date.toDateString()) && (
                <div className="day">
                  {date.toLocaleDateString("fa-IR", { dateStyle: "long" })}
                </div>
              )}
              <div
                id={"event-" + e.seq}
                className={
                  "bubble " +
                  (e.author === account.id ? "own " : "") +
                  (e.type === "request" ? "full" : "")
                }
              >
                <small className="bubble-meta">
                  {e.author === t!.buyerId
                    ? data.buyers.find((b) => b.id === e.author)!.displayName
                    : maker.name}{" "}
                  ·{" "}
                  {date.toLocaleTimeString("fa-IR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </small>
                {e.type === "request" ? (
                  <RequestCard
                    card={card!}
                    reply={() => {
                      link(card!.id);
                      input.current?.focus();
                    }}
                  />
                ) : (
                  <>
                    <div dir="auto">{activity(e)}</div>
                    {e.type === "decision" && e.text && (
                      <div dir="auto">{e.text}</div>
                    )}
                    {card && <a href={"#card-" + card.id}>مشاهده درخواست</a>}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="compose conversation-compose">
        {!ref && (
          <p className="inbox-quick-caption">
            پاسخ سریع <span>قبل از ارسال می‌توانید آن را تغییر دهید.</span>
          </p>
        )}
        <div className="actions quick-replies">
          {ref ? (
            <button onClick={() => link(undefined)}>حذف پیوند درخواست</button>
          ) : (
            (buyer
              ? [
                  ["سلام، این محصول موجوده؟", "سلام، این محصول موجوده؟"],
                  ["زمان تحویل چقدره؟", "زمان تحویل چقدره؟"],
                ]
              : [
                  [
                    "سلام و خوشامدگویی",
                    "سلام، ممنون از پیام‌تون. چطور می‌تونم کمکتون کنم؟",
                  ],
                  [
                    "هماهنگی زمان تحویل",
                    "لطفاً زمان مناسب تحویل رو بفرمایید تا هماهنگ کنیم.",
                  ],
                ]
            ).map(([label, text]) => (
              <button
                key={label}
                disabled={!!body || busy || !!pending}
                onClick={() => {
                  set(text);
                  input.current?.focus();
                }}
              >
                {label}
              </button>
            ))
          )}
        </div>
        <div className="actions composer-input">
          <textarea
            rows={1}
            dir="auto"
            ref={input}
            value={
              pending?.action.type === "message" ? pending.action.text : body
            }
            disabled={busy || !!pending}
            onChange={(e) => set(e.target.value)}
            aria-label="متن پیام"
            placeholder="پیام بنویسید…"
          />
          <button
            className="primary"
            disabled={busy || !body.trim() || !!pending}
            onClick={async () => {
              sending.current = crypto.randomUUID();
              if (
                await act(
                  {
                    type: "message",
                    id: t?.id ?? listingId,
                    thread: !!t,
                    text: body,
                    requestId: ref,
                  },
                  sending.current,
                )
              ) {
                set("");
                link(undefined);
                requestAnimationFrame(() => input.current?.focus());
              }
            }}
          >
            <SendHorizontal size={18} />
            ارسال
          </button>
        </div>
      </div>
    </>
  );
}

