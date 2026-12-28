"use client";
import { Dialog } from "@/components/dialog";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";
import { useMarket } from "../providers";
import { Back, Future } from "@/components/shell";
import { Products, Price, Save, Terms } from "@/components/product-card";
import { categories } from "@/domain/categories";
import { related, deliveries } from "@/domain/catalog";
import { fa } from "@/domain/format";
import { Photo, makerPortrait } from "@/components/photo";
import { Description } from "@/components/description";
import { useRecordListingView } from "@/features/discovery/listing-views";
export default function Detail() {
  const { data, temporary } = useMarket(),
    p = useSearchParams(),
    id = p.get("id"),
    [photo, pick] = useState(0),
    [large, zoom] = useState(false);
  const l = data.listings.find((l) => l.id === id);
  useRecordListingView(l?.status === "active" ? l.id : undefined, temporary);
  const receipt = data.unseen.find((r) => r.result === id),
    { drafts } = useMarket();
  useEffect(() => {
    if (receipt) void drafts.observe(receipt.operationId).catch(() => {});
  }, [receipt?.operationId]);
  if (!l)
    return (
      <>
        <h1>
          {data.deleted.some((x) => x.id === id)
            ? "آگهی حذف شده است"
            : "آگهی پیدا نشد"}
        </h1>
        <Link className="section-link" href="/browse/">
          همه محصولات
        </Link>
      </>
    );
  const c = categories.find((c) => Object.hasOwn(c.children, l.leaf))!,
    maker = data.makers.find((m) => m.id === l.makerId)!,
    owner = maker.id === data.account?.makerId;
  const others = related(data.listings, l),
    first = l.supply === "ready" && l.price.kind === "fixed";

  const current = photo < l.photos.length ? photo : 0;
  return (
    <>
      <div className="row">
        <Back />
        <Link className="section-link" href="/browse/">
          همه محصولات
        </Link>
      </div>
      <section className="detail">
        <div>
          <button
            className="zoom"
            aria-label="بزرگ‌نمایی عکس"
            onClick={() => zoom(true)}
          >
            <Photo
              width="540"
              height="540"
              photo={l.photos[current]}
              alt={l.title}
            />
          </button>
          {large && (
            <Dialog title={l.title} close={() => zoom(false)}>
              <Photo
                width="800"
                height="800"
                photo={l.photos[current]}
                alt={l.title}
              />
            </Dialog>
          )}
          <p aria-live="polite">
            عکس {fa(current + 1)} از {fa(l.photos.length)}
            {typeof l.photos[current] === "number" && " · تصویر نمونهٔ دسته"}
          </p>
          <div className="actions">
            {l.photos.map((x, i) => (
              <button
                className="thumb"
                key={i}
                onClick={() => pick(i)}
                aria-label={"عکس " + fa(i + 1)}
                aria-pressed={current === i}
              >
                <Photo photo={x} small width="72" height="72" alt="" />
              </button>
            ))}
          </div>
        </div>
        <div>
          <Link href={"/browse/?category=" + c.id + "&leaf=" + l.leaf}>
            {c.title} / {c.children[l.leaf]}
          </Link>
          <div className="row">
            <h1>{l.title}</h1>
            <Save id={l.id} />
          </div>
          <Price item={l} />
          <Terms item={l} />
          <p>
            {l.city} · {l.delivery.map((d) => deliveries[d]).join("، ")}
            {l.gift && " · مناسب هدیه"}
          </p>
          <Link className="maker-link" href={"/maker/?id=" + maker.id}>
            {makerPortrait(maker.photo, maker.id) ? (
              <Photo photo={makerPortrait(maker.photo, maker.id)!} alt="" width="48" height="48" />
            ) : (
              <i>{maker.name[0]}</i>
            )}
            {maker.name} · {maker.city}
          </Link>
          {l.status === "unavailable" && (
            <p>عرضهٔ این محصول موقتاً متوقف شده است.</p>
          )}
          <div className="actions detail-actions">
            {owner ? (
              <Future primary intent="mine" id={l.id}>
                مدیریت آگهی
              </Future>
            ) : l.status === "unavailable" ? (
              data.threads.some((t) => t.listingId === id) && (
                <Future intent="chat" id={l.id}>
                  ادامه گفت‌وگو
                </Future>
              )
            ) : (
              (first ? ["request", "chat"] : ["chat", "request"]).map(
                (intent, i) => (
                  <Future key={intent} primary={!i} id={l.id} intent={intent}>
                    {intent === "request"
                      ? "درخواست سفارش"
                      : "گفت‌وگو با سازنده"}
                  </Future>
                ),
              )
            )}
          </div>
          {data.account && !owner && l.status === "active" && (
            <small>
              {!data.choices.some((a) => a.makerId === maker.id) &&
                "این سازنده حساب پاسخ‌گویی در این مرورگر ندارد."}
            </small>
          )}
          <Description item={l} />
        </div>
      </section>
      {others.length > 0 && (
        <>
          <h2>محصولات مرتبط</h2>
          <Products items={others} />
        </>
      )}
    </>
  );
}
