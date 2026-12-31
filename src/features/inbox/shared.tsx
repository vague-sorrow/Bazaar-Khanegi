"use client";
import { makerPortrait, accountPortrait } from "@/components/photo";
import Link from "@/components/navigation-feedback";
import { useMarket } from "@/app/providers";
import { Price, Terms } from "@/components/product-card";
import { calendar } from "@/domain/draft";
import { fa, normalize } from "@/domain/format";
import { deliveries, titles } from "@/domain/catalog";
import { units } from "@/domain/categories";
import {
  Package,
  UserRound,
  Store,
  Truck,
  SlidersHorizontal,
  CalendarDays,
  MessageSquareText,
  Info,
} from "lucide-react";
import type { Card, Snapshot, Thread, ChatEvent } from "@/domain/types";
export const cardUrl = (c: Card) =>
  "/inbox/?thread=" + c.threadId + "&request=" + c.id;
export function Summary({ s }: { s: Snapshot }) {
  const quantity =
    fa(Number(normalize(s.quantity).replace(/[,٬]/g, "").replace("٫", "."))) +
    " " +
    units[s.unit];
  const hasOptions = Object.keys(s.options).length > 0;
  return (
    <div className="summary request-summary">
      <div className="request-summary-product">
        <span className="request-summary-icon">
          <Package size={22} aria-hidden="true" />
        </span>
        <div>
          <strong>{s.title}</strong>
        </div>
      </div>
      <dl className="request-summary-facts">
        <div>
          <dt>
            <Store size={15} aria-hidden="true" />
            سازنده
          </dt>
          <dd>{s.maker}</dd>
        </div>
        <div>
          <dt>
            <UserRound size={15} aria-hidden="true" />
            خریدار
          </dt>
          <dd>{s.buyer}</dd>
        </div>
        <div>
          <dt>
            <Package size={15} aria-hidden="true" />
            مقدار
          </dt>
          <dd>{quantity}</dd>
        </div>
        <div>
          <dt>
            <Truck size={15} aria-hidden="true" />
            روش تحویل
          </dt>
          <dd>{deliveries[s.delivery]}</dd>
        </div>
      </dl>
      <div className="request-summary-unit">
        <div>
          <span>قیمت واحد</span>
          <Price item={s} />
        </div>
        <Terms item={s} />
      </div>
      {(hasOptions || s.personal || s.note || s.date) && (
        <div className="request-summary-extras">
          {hasOptions && (
            <dl className="request-summary-options">
              {Object.entries(s.options).map(([k, v]) => (
                <div key={k}>
                  <dt>{titles[k]}</dt>
                  <dd>
                    <bdi>{v}</bdi>
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {s.personal && (
            <div className="request-summary-note">
              <span>
                <SlidersHorizontal size={16} aria-hidden="true" />
                شخصی‌سازی
              </span>
              <bdi>{s.personal}</bdi>
            </div>
          )}
          {s.note && (
            <div className="request-summary-note">
              <span>
                <MessageSquareText size={16} aria-hidden="true" />
                یادداشت
              </span>
              <bdi>{s.note}</bdi>
            </div>
          )}
          {s.date && (
            <div className="request-summary-note">
              <span>
                <CalendarDays size={16} aria-hidden="true" />
                تاریخ مطلوب
              </span>
              <bdi>{calendar.format(new Date(s.date))}</bdi>
            </div>
          )}
        </div>
      )}
      <div className="request-summary-total">
        <strong>
          {s.total === null ? (
            "نیازمند هماهنگی با سازنده"
          ) : (
            <>
              <span>
                {s.price.kind === "from" ? "حداقل برآورد" : "مبلغ کالا"} ·{" "}
              </span>
              <b>{fa(s.total)} تومان</b>
            </>
          )}
        </strong>
        <small className="request-total-note"><Info size={15} aria-hidden="true"/><span>هزینه ارسال در این مبلغ لحاظ نشده است. مبلغ نهایی را با سازنده هماهنگ کنید.</span></small>
      </div>
    </div>
  );
}
export function peer(t: Thread, data: ReturnType<typeof useMarket>["data"]) {
  const m = data.makers.find((m) => m.id === t.makerId)!,
    b = data.buyers.find((a) => a.id === t.buyerId)!;
  return data.account!.id === t.buyerId
    ? { name: m.name, photo: makerPortrait(m.photo, m.id) }
    : { name: b.displayName, photo: accountPortrait(b.photo, b.makerId, b.id) };
}
export function activity(e: ChatEvent) {
  if (e.type !== "decision") return e.text;
  return e.to === "accepted"
    ? "سازنده درخواست را برای ادامه هماهنگی پذیرفت."
    : e.to === "cancelled"
      ? "خریدار درخواست را لغو کرد."
      : e.to === "rejected"
        ? "سازنده درخواست را رد کرد."
        : "در حال هماهنگی";
}
export function Recovery() {
  const { data } = useMarket();
  return data.chatResults.map((r) => {
    const c = data.cards.find((c) => c.id === r.result);
    return (
      <Link
        key={r.operationId}
        href={c ? cardUrl(c) : "/inbox/?thread=" + r.result}
      >
        مشاهده نتیجه ثبت قبلی
      </Link>
    );
  });
}
