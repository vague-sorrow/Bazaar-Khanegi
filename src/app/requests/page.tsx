"use client";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ClipboardList,
  MessageCircle,
  PackageCheck,
} from "lucide-react";
import { Photo } from "@/components/photo";
import { fa } from "@/domain/format";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMarket } from "../providers";
import { SignIn } from "@/features/listings/controls";
import { cardUrl, Recovery } from "@/features/inbox/shared";
import { statuses, isOpen } from "@/domain/request";
import { units } from "@/domain/categories";
import { deliveries } from "@/domain/catalog";
import "./requests.css";
export default function Requests() {
  const { data } = useMarket(),
    p = useSearchParams(),
    received = p.get("view") === "received",
    listing = p.get("listing");
  if (!data.account)
    return (
      <SignIn intent={"requests&view=" + (received ? "received" : "sent")} />
    );
  const allCards = data.events
    .filter((e) => e.type === "request")
    .reverse()
    .map((e) => data.cards.find((c) => c.id === e.requestId)!);
  const sent = allCards.filter((c) => c.snapshot.buyerId === data.account!.id);
  const incoming = allCards.filter(
    (c) => c.snapshot.makerId === data.account!.makerId,
  );
  const cards = (received ? incoming : sent).filter(
    (c) =>
      listing === null ||
      (c.snapshot.listingId === listing && isOpen(c.status)),
  );
  const openCount = cards.filter((c) => isOpen(c.status)).length;
  return (
    <section className="requests-hub">
      <div className="requests-heading">
        <div>
          <h1>درخواست‌های من</h1>
          <p>وضعیت درخواست‌های خرید و فروش خود را دنبال کنید.</p>
        </div>
        <Link className="btn requests-chat-link" href="/inbox/">
          <MessageCircle size={20} aria-hidden="true" /> گفت‌وگوها
        </Link>
      </div>
      <div className="requests-panel">
        <nav className="requests-role-tabs" aria-label="نوع درخواست">
          <Link
            aria-current={!received && !listing ? "page" : undefined}
            href="/requests/?view=sent"
          >
            <ArrowUpRight size={19} aria-hidden="true" />
            <span>ارسالی</span>
            <b>{fa(sent.length)}</b>
          </Link>
          <Link
            aria-current={received && !listing ? "page" : undefined}
            href="/requests/?view=received"
          >
            <ArrowDownLeft size={19} aria-hidden="true" />
            <span>دریافتی</span>
            <b>{fa(incoming.length)}</b>
          </Link>
        </nav>
        <div className="requests-overview">
          <div>
            <h2>
              {listing
                ? "درخواست‌های باز این آگهی"
                : received
                  ? "درخواست‌های دریافتی"
                  : "درخواست‌های ارسالی"}
            </h2>
            <p>
              {received
                ? "درخواست‌هایی که خریداران برای محصولات شما ثبت کرده‌اند."
                : "درخواست‌هایی که برای خرید محصول به سازنده‌ها فرستاده‌اید."}
            </p>
          </div>
          {cards.length > 0 && (
            <span className="requests-open-count">
              {fa(openCount)} درخواست باز
            </span>
          )}
          {listing && (
            <Link
              className="requests-reset"
              href={"/requests/?view=" + (received ? "received" : "sent")}
            >
              همهٔ درخواست‌ها
            </Link>
          )}
        </div>
        <div className="requests-recovery">
          <Recovery />
        </div>
        {!cards.length ? (
          <div className="requests-empty">
            <span className="requests-empty-icon">
              <ClipboardList size={30} aria-hidden="true" />
            </span>
            <div>
              <h3>
                {listing
                  ? "درخواست بازی برای این آگهی ندارید."
                  : received
                    ? "هنوز درخواستی دریافت نکرده‌اید"
                    : "هنوز درخواستی نفرستاده‌اید"}
              </h3>
              <p>
                {listing
                  ? "درخواست‌های جدید این آگهی در همین بخش نمایش داده می‌شوند."
                  : received
                    ? "وقتی خریدار برای یکی از محصولاتتان درخواست ثبت کند، از همین‌جا می‌توانید آن را بررسی کنید."
                    : "یک محصول را انتخاب کنید و درخواست سفارش بفرستید؛ سپس وضعیت آن در این بخش نمایش داده می‌شود."}
              </p>
            </div>
            <Link
              className="btn primary"
              href={received ? "/mine/" : "/browse/"}
            >
              {received ? "آگهی‌های من" : "مرور محصولات"}
              <ChevronLeft size={18} aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="requests-list">
            {cards.map((c) => {
              const photo = data.listings.find(
                (l) => l.id === c.snapshot.listingId,
              )?.photos[0];
              return (
                <Link
                  className="threadRow requests-row"
                  key={c.id}
                  href={cardUrl(c)}
                >
                  <div className="requests-thumbnail">
                    {photo ? (
                      <Photo
                        photo={photo}
                        alt=""
                        small
                        width="64"
                        height="64"
                      />
                    ) : (
                      <PackageCheck size={26} aria-hidden="true" />
                    )}
                  </div>
                  <div className="requests-row-copy">
                    <strong>{c.snapshot.title}</strong>
                    <div>
                      {received ? "خریدار" : "سازنده"}:{" "}
                      {received ? c.snapshot.buyer : c.snapshot.maker}
                    </div>
                    <div>
                      {c.snapshot.quantity} {units[c.snapshot.unit]} ·{" "}
                      {deliveries[c.snapshot.delivery]}
                    </div>
                    <time dateTime={c.time}>
                      {new Date(c.time).toLocaleString("fa-IR")}
                    </time>
                  </div>
                  <div className="requests-row-status">
                    <b className={"state " + c.status}>{statuses[c.status]}</b>
                    <span>
                      مشاهده درخواست{" "}
                      <ChevronLeft size={16} aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
