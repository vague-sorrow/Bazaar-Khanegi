"use client";
import { Back } from "@/components/shell";
import {
  MessagesSquare,
  ClipboardList,
  Repeat2,
  ChevronLeft,
  MessageCircle,

  Search,
  X,
  Inbox as InboxIcon,
  PackageCheck,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import Link from "@/components/navigation-feedback";
import { useMarket } from "../providers";
import { SignIn } from "@/features/listings/controls";
import { Photo, makerPortrait, accountPortrait } from "@/components/photo";
import { activity, peer, Recovery } from "@/features/inbox/shared";
import { Conversation } from "@/features/inbox/conversation";
import { fa, normalize } from "@/domain/format";
import { isOpen } from "@/domain/request";
import "./inbox.css";
import "@/components/workspace-cross-link.css";

type ThreadFilter = "all" | "unread" | "open";
type ThreadRole = "all" | "buy" | "sell";
const roleLabels: Record<ThreadRole, string> = {
  all: "همه",
  buy: "خرید",
  sell: "فروش",
};
const filterLabels: Record<ThreadFilter, string> = {
  all: "همه وضعیت‌ها",
  unread: "خوانده‌نشده",
  open: "درخواست‌های باز",
};
const searchText = (s: string) => normalize(s).toLocaleLowerCase("fa-IR");
export default function Inbox() {
  const { data } = useMarket(),
    p = useSearchParams();
  const id = p.get("thread"),
    request = p.get("request"),
    listing = p.get("listing");
  const l = data.listings.find((l) => l.id === listing);
  if (!data.account)
    return (
      <SignIn
        intent={
          l
            ? "chat&id=" + l.id
            : "inbox" +
              (id
                ? "&thread=" +
                  encodeURIComponent(id) +
                  (request ? "&request=" + encodeURIComponent(request) : "")
                : "")
        }
      />
    );
  return <InboxContent key={data.account.id} />;
}
function InboxContent() {
  const { data } = useMarket(),
    p = useSearchParams(),
    account = data.account!;
  const id = p.get("thread"),
    request = p.get("request"),
    listing = p.get("listing");
  const l = data.listings.find((l) => l.id === listing);
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<ThreadRole>(() =>
    p.get("role") === "buy" ? "buy" : p.get("role") === "sell" ? "sell" : "all",
  );
  const [filter, setFilter] = useState<ThreadFilter>(() =>
    p.get("filter") === "unread"
      ? "unread"
      : p.get("filter") === "open"
        ? "open"
        : "all",
  );
  const t = data.threads.find((t) =>
    id !== null
      ? t.id === id
      : t.listingId === listing && t.buyerId === data.account!.id,
  );
  const selectedThreadId = t?.id;
  const valid =
    ["thread", "request", "listing"].every((k) => p.getAll(k).length <= 1) &&
    (request === null ||
      (id && data.cards.some((c) => c.threadId === id && c.id === request)));
  const rows = data.threads
    .map((t) => {
      const events = data.events.filter((e) => e.threadId === t.id);
      const cards = data.cards.filter((c) => c.threadId === t.id);
      const open = cards.find((c) => isOpen(c.status));
      const last = events.at(-1)!;
      const person = peer(t, data);
      const title =
        data.listings.find((l) => l.id === t.listingId)?.title || t.title;
      const buyer = t.buyerId === account.id;
      return {
        t,
        last,
        person,
        title,
        buyer,
        open,
        count: events.filter((e) => data.unread.includes(e.seq)).length,
        search: searchText(
          [
            person.name,
            title,
            ...events.map((e) => activity(e) + " " + e.text),
          ].join(" "),
        ),
      };
    })
    .sort((a, b) => b.last.seq - a.last.seq);
  const roleRows = rows.filter(
    (row) => role === "all" || (role === "buy" ? row.buyer : !row.buyer),
  );
  const unreadByRole = {
    all: rows.reduce((sum, row) => sum + row.count, 0),
    buy: rows
      .filter((row) => row.buyer)
      .reduce((sum, row) => sum + row.count, 0),
    sell: rows
      .filter((row) => !row.buyer)
      .reduce((sum, row) => sum + row.count, 0),
  };
  const counts: Record<ThreadFilter, number> = {
    all: roleRows.length,
    unread: roleRows.filter((row) => row.count > 0).length,
    open: roleRows.filter((row) => !!row.open).length,
  };
  const terms = searchText(query).split(/\s+/).filter(Boolean);
  const visibleRows = roleRows.filter(
    (row) =>
      (filter === "all" ||
        (filter === "unread" ? row.count > 0 : !!row.open)) &&
      terms.every((term) => row.search.includes(term)),
  );
  function resetFilters() {
    setRole("all");
    setFilter("all");
    setQuery("");
  }
  const controls = (compact = false) => (
    <div className="inbox-controls">
      <div className="inbox-role-tabs" role="group" aria-label="نقش در گفتگو">
        {(["all", "buy", "sell"] as ThreadRole[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={role === key}
            onClick={() => setRole(key)}
          >
            {roleLabels[key]}
            {!compact && unreadByRole[key] > 0 && (
              <b aria-label={fa(unreadByRole[key]) + " پیام خوانده‌نشده"}>
                {fa(unreadByRole[key])}
              </b>
            )}
          </button>
        ))}
      </div>
      <div className="inbox-search-group">
        <label className="inbox-search-label" htmlFor="inbox-search">
          جست‌وجوی گفتگوها
        </label>
        <div className="inbox-search-field">
          <Search size={20} aria-hidden="true" />
          <input
            id="inbox-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="نام، محصول یا متن پیام"
            dir="auto"
          />
          {query && (
            <button
              type="button"
              aria-label="پاک کردن جست‌وجو"
              onClick={() => {
                setQuery("");
                document.getElementById("inbox-search")?.focus();
              }}
            >
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      <div className="inbox-filters" role="group" aria-label="فیلتر گفتگوها">
        {(["all", "unread", "open"] as ThreadFilter[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
          >
            {filterLabels[key]} {!compact && <b aria-hidden="true">{fa(counts[key])}</b>}
            <span className="inbox-sr-only">، {fa(counts[key])} گفتگو</span>
          </button>
        ))}
      </div>
      <p className="inbox-sr-only" role="status">
        {fa(visibleRows.length)} گفتگو نمایش داده می‌شود
      </p>
    </div>
  );
  const list = (compact = false) => (
    <>
      <div className="inbox-threads">
        {visibleRows.map(({ t, last, count, person, title, buyer, open }) => (
          <Link
            aria-current={t.id === selectedThreadId ? "page" : undefined}
            key={t.id}
            href={
              "/inbox/?thread=" + t.id + (role !== "all" ? "&role=" + role : "")
            }
            className={"threadRow" + (count ? " unread" : "")}
          >
            <div className="thread-avatar">
              {person.photo ? (
                <Photo photo={person.photo} alt="" width="56" height="56" />
              ) : (
                <i>{person.name[0]}</i>
              )}
              {!compact && count > 0 && <span className="thread-dot" aria-hidden="true" />}
            </div>
            <div className="thread-text">
              <div className="thread-top">
                <strong>{person.name}</strong>
                <time
                  dateTime={last.time}
                  title={new Date(last.time).toLocaleString("fa-IR")}
                >
                  {new Date(last.time).toLocaleDateString("fa-IR", {
                    month: "short",
                    day: "numeric",
                  })}
                </time>
              </div>
              <div className="thread-product">{title}</div>
              <small className="inbox-role-label">
                {buyer ? "خرید شما" : "فروش شما"}
              </small>
              <div className="thread-bottom">
                {compact && open && last.type === "request" ? (
                  <small className="thread-preview inbox-open-badge">
                    <PackageCheck size={15} aria-hidden="true" />
                    {open.status === "coordination"
                      ? "هماهنگی سفارش"
                      : buyer
                        ? "درخواست ارسال‌شده"
                        : "درخواست برای بررسی"}
                    <span className="inbox-sr-only"> {activity(last)}</span>
                  </small>
                ) : (
                  <small className="thread-preview" dir="auto">
                    {activity(last)} {last.type === "decision" && last.text}
                  </small>
                )}
                {count > 0 && (
                  <b className="counter">{fa(count)}{compact ? <span className="inbox-sr-only"> خوانده‌نشده</span> : " خوانده‌نشده"}</b>
                )}
              </div>
              {open && !(compact && last.type === "request") && (
                <div className="inbox-open-badge">
                  <PackageCheck size={15} aria-hidden="true" />
                  {open.status === "coordination"
                    ? "هماهنگی سفارش"
                    : buyer
                      ? "درخواست ارسال‌شده"
                      : "درخواست برای بررسی"}
                </div>
              )}
            </div>
            <ChevronLeft
              className="thread-arrow"
              size={18}
              aria-hidden="true"
            />
          </Link>
        ))}
      </div>
      {!visibleRows.length && (
        <div className="inbox-filter-empty">
          <InboxIcon aria-hidden="true" size={30} />
          <strong>
            {query.trim()
              ? "گفتگویی با این جست‌وجو پیدا نشد."
              : filter === "unread"
                ? "همهٔ پیام‌ها خوانده شده‌اند."
                : filter === "open"
                  ? "در این بخش درخواست بازی نیست."
                  : role === "buy"
                    ? "هنوز گفت‌وگویی برای خرید ندارید."
                    : role === "sell"
                      ? "هنوز گفت‌وگویی برای فروش ندارید."
                      : "گفت‌وگویی پیدا نشد."}
          </strong>
          <button type="button" onClick={resetFilters}>
            نمایش همهٔ گفتگوها
          </button>
        </div>
      )}
    </>
  );
  const empty = (
    <div className="inbox-empty">
      <span className="inbox-empty-icon">
        <MessageCircle aria-hidden="true" />
      </span>
      <h2>هنوز گفت‌وگویی ندارید.</h2>
      <p>
        برای هماهنگی خرید به سازنده پیام بدهید. پیام‌های خریداران محصولات شما هم
        اینجا نمایش داده می‌شود.
      </p>
      <Link className="btn primary" href="/browse/">
        کشف محصولات
      </Link>
    </div>
  );
  if (
    valid &&
    (t ||
      (id === null &&
        l?.status === "active" &&
        l.makerId !== account.makerId)) &&
    !(id !== null && listing !== null)
  ) {
    const activeMaker = t ? undefined : data.makers.find((m) => m.id === l?.makerId);
    const person = t
      ? peer(t, data)
      : { name: activeMaker?.name ?? "سازنده", photo: makerPortrait(activeMaker?.photo, activeMaker?.id) };
    const buying = !t || t.buyerId === account.id;
    return (
      <section className="work chat">
        <div className="rail">
          <div className="inbox-rail-head">
            <div className="inbox-rail-title">
              <MessagesSquare size={21} aria-hidden="true" />
              <div>
                <h2>گفت‌وگوها</h2>
                <span>{fa(rows.length)} گفت‌وگو</span>
              </div>
            </div>
            <Link className="section-link inbox-orders workspace-cross-link" href="/requests/">
              <ClipboardList size={18} aria-hidden="true" /> درخواست‌های من
            </Link>
          </div>
          {rows.length ? (
            <>
              {controls()}
              {list()}
            </>
          ) : (
            <p className="rail-empty">
              گفت‌وگوهای شما اینجا نمایش داده می‌شوند.
            </p>
          )}
        </div>
        <div className="room">
          <div className="conversation-toolbar">
            <div className="conversation-participant">
              <span className="conversation-peer-avatar" aria-hidden="true">
                {person.photo ? (
                  <Photo photo={person.photo} alt="" width="48" height="48" />
                ) : (
                  <i>{person.name[0]}</i>
                )}
              </span>
              <div>
                <strong>{person.name}</strong>
                <small>{buying ? "گفت‌وگوی خرید" : "گفت‌وگوی فروش"}</small>
              </div>
            </div>
            <div className="conversation-toolbar-actions">
              <Back fallback="/inbox/" />
              <Link
                className="section-link conversation-switch"
                href={
                  "/login/?intent=inbox" +
                  (t
                    ? "&thread=" + t.id + (request ? "&request=" + request : "")
                    : "")
                }
              >
                <Repeat2 size={18} aria-hidden="true" />
                <span className="conversation-switch-label">
                  <span>تغییر حساب</span>
                  <small>حساب شما: {account.displayName}</small>
                </span>
              </Link>
            </div>
          </div>
          <Conversation
            key={
              account.id + (t?.listingId || l!.id) + (t?.buyerId || account.id)
            }
            thread={t}
            listingId={t?.listingId ?? l!.id}
            request={request}
          />
        </div>
      </section>
    );
  }
  return (
    <section className="inbox-hub inbox-modern">
      <div className="inbox-list-panel">
        <div className="inbox-heading">
          <div className="inbox-list-identity">
            <span className="inbox-account-avatar" aria-hidden="true">
              {accountPortrait(account.photo, account.makerId, account.id) ? (
                <Photo photo={accountPortrait(account.photo, account.makerId, account.id)!} alt="" width="50" height="50" />
              ) : (
                <i>{account.displayName[0]}</i>
              )}
            </span>
            <div>
              <h1>گفت‌وگوها</h1>
              <small>
                <b>{account.displayName}</b> · {fa(rows.length)} گفت‌وگو
                {data.unread.length > 0 && (
                  <span className="inbox-unread-summary"> · {fa(data.unread.length)} خوانده‌نشده</span>
                )}
              </small>
            </div>
          </div>
          <div className="inbox-heading-actions">
            <Link className="section-link inbox-orders workspace-cross-link" href="/requests/">
              <ClipboardList size={18} aria-hidden="true" /> درخواست‌های من
            </Link>
            <Link className="section-link inbox-account-switch" href="/login/?intent=inbox">
              <Repeat2 size={18} aria-hidden="true" /> تغییر حساب
            </Link>
          </div>
        </div>

        <Recovery />
        {(id !== null || listing !== null || request !== null) && (
          <p role="alert">این مورد در این حساب در دسترس نیست.</p>
        )}
        {rows.length ? (
          <>
            {controls(true)}
            {list(true)}
          </>
        ) : (
          empty
        )}
      </div>
    </section>
  );
}



