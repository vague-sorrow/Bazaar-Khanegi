"use client";
import { makerPortrait } from "@/components/photo";
import Link from "next/link";
import { useMarket } from "@/app/providers";
import { Price, Terms } from "@/components/product-card";
import { calendar } from "@/domain/draft";
import { fa, normalize } from "@/domain/format";
import { deliveries, titles } from "@/domain/catalog";
import { units } from "@/domain/categories";
import type { Card, Snapshot, Thread, ChatEvent } from "@/domain/types";
export const cardUrl = (c: Card) =>
  "/inbox/?thread=" + c.threadId + "&request=" + c.id;
export function Limit({ maker }: { maker: string }) {
  const { data } = useMarket();
  return !data.choices.some((a) => a.makerId === maker) 
    ? <small><strong>این سازنده حساب پاسخ‌گویی در این مرورگر ندارد.</strong></small>
    : null;
}
export function Summary({ s }: { s: Snapshot }) {
  return (
    <div className="summary">
      <div>
        محصول <b>{s.title}</b>
      </div>
      <div>
        سازنده <b>{s.maker}</b>
      </div>
      <div>
        خریدار <b>{s.buyer}</b>
      </div>
      <Terms item={s} />
      <Price item={s} />
      <div>
        مقدار{" "}
        <b>
          {fa(
            Number(
              normalize(s.quantity).replace(/[,٬]/g, "").replace("٫", "."),
            ),
          )}{" "}
          {units[s.unit]}
        </b>
      </div>
      <div>
        تحویل <b>{deliveries[s.delivery]}</b>
      </div>
      {Object.entries(s.options).map(([k, v]) => (
        <div key={k}>
          {titles[k]} <bdi>{v}</bdi>
        </div>
      ))}
      {s.personal && (
        <p>
          شخصی‌سازی · <bdi>{s.personal}</bdi>
        </p>
      )}
      {s.note && (
        <p>
          یادداشت · <bdi>{s.note}</bdi>
        </p>
      )}
      {s.date && (
        <p>
          تاریخ مطلوب · <bdi>{calendar.format(new Date(s.date))}</bdi>
        </p>
      )}
      <strong>
        {s.total === null
          ? "نیازمند هماهنگی با سازنده"
          : (s.price.kind === "from" ? "حداقل برآورد" : "مبلغ کالا") +
            " · " +
            fa(s.total) +
            " تومان"}
      </strong>
      <small>بدون هزینه ارسال · مبلغ نهایی نیست</small>
    </div>
  );
}
export function peer(t: Thread, data: ReturnType<typeof useMarket>["data"]) {
  const m = data.makers.find((m) => m.id === t.makerId)!,
    b = data.buyers.find((a) => a.id === t.buyerId)!;
  return data.account!.id === t.buyerId
    ? { name: m.name, photo: makerPortrait(m.photo, m.id) }
    : { name: b.displayName, photo: makerPortrait(b.photo, b.makerId) };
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
