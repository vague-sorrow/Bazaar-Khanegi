"use client";
import "./listing-detail.css";
import { Dialog } from "@/components/dialog";
import { RouteEmpty } from "@/components/controls";
import { Maximize2, ChevronLeft, ChevronRight, MapPin, Truck, Gift } from "lucide-react";
import Link from "@/components/navigation-feedback";
import { useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";
import { useMarket } from "../providers";
import { Back, Future } from "@/components/shell";
import { Products, Save, Terms } from "@/components/product-card";
import { categories, units } from "@/domain/categories";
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
      <RouteEmpty title={data.deleted.some((x)=>x.id===id) ? "آگهی حذف شده است" : "آگهی پیدا نشد"}
        description="این آگهی دیگر در دسترس نیست. می‌توانید محصولات مشابه را در بازار پیدا کنید."
        action="همه محصولات" href="/browse/" secondary={{label:"خانه",href:"/"}} />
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
        <div className="detail-media">
          <div className="detail-gallery-frame">
          <button
            className="zoom detail-main-photo"
            aria-label="بزرگ‌نمایی عکس"
            onClick={() => zoom(true)}
          >
            <Photo
              width="540"
              height="540"
              photo={l.photos[current]} listingId={l.id}
              alt={l.title}
            />
            <span className="detail-zoom-icon" aria-hidden="true"><Maximize2 size={20}/></span>
          </button>
          {l.photos.length > 1 && <>
            <button type="button" className="detail-gallery-prev" aria-label="عکس قبلی" disabled={current === 0} onClick={() => pick(current - 1)}><ChevronRight aria-hidden="true" size={23}/></button>
            <button type="button" className="detail-gallery-next" aria-label="عکس بعدی" disabled={current === l.photos.length - 1} onClick={() => pick(current + 1)}><ChevronLeft aria-hidden="true" size={23}/></button>
            <span className="detail-gallery-counter" aria-hidden="true">{fa(current+1)} / {fa(l.photos.length)}</span>
          </>}
          </div>
          {large && (
            <Dialog title={l.title} close={() => zoom(false)}>
              <Photo
                width="800"
                height="800"
                photo={l.photos[current]} listingId={l.id}
                alt={l.title}
              />
            </Dialog>
          )}
          <p className="detail-photo-caption" aria-live="polite">
            عکس {fa(current + 1)} از {fa(l.photos.length)}
            {typeof l.photos[current] === "number" && <span>تصویر نمونهٔ دسته</span>}
          </p>
          {l.photos.length > 1 && <div className="actions detail-gallery-thumbs">
            {l.photos.map((x, i) => (
              <button
                className="thumb"
                key={i}
                onClick={() => pick(i)}
                aria-label={"عکس " + fa(i + 1)}
                aria-pressed={current === i}
              >
                <Photo photo={x} listingId={l.id} small width="72" height="72" alt="" />
              </button>
            ))}
          </div>}
        </div>
        <div className="detail-information">
          <nav className="detail-category-nav" aria-label="دسته‌بندی محصول">
            <Link href={"/browse/?category=" + encodeURIComponent(c.id)}>{c.title}</Link>
            <span aria-hidden="true">/</span>
            <Link href={"/browse/?category=" + encodeURIComponent(c.id) + "&leaf=" + encodeURIComponent(l.leaf)}>{c.children[l.leaf]}</Link>
          </nav>
          <div className="row">
            <h1>{l.title}</h1>
            <Save id={l.id} />
          </div>
          <div className="detail-summary-grid">
          <div className="detail-offer-panel">
            <div className="detail-offer-price">
              <div>
                <span className="detail-price-kind">{l.price.kind === "fixed" ? "قیمت ثابت" : l.price.kind === "from" ? "قیمت پایه" : "قیمت توافقی"}</span>
                <strong className="price">{l.price.amount ? <>{fa(l.price.amount)} <small>تومان / {units[l.unit]}</small></> : <small>توافق با سازنده / {units[l.unit]}</small>}</strong>
              </div>
              <Terms item={l} />
            </div>
            <div className="detail-logistics">
              <span><MapPin size={17} aria-hidden="true"/><b>{l.city}</b></span>
              <span><Truck size={17} aria-hidden="true"/>{l.delivery.map((d) => deliveries[d]).join("، ")}</span>
              {l.gift && <span><Gift size={17} aria-hidden="true"/>مناسب هدیه</span>}
            </div>
          </div>
          <Link className="maker-link" href={"/maker/?id=" + maker.id}>
            <span className="detail-maker-group">
            {makerPortrait(maker.photo, maker.id) ? (
              <Photo photo={makerPortrait(maker.photo, maker.id)!} alt="" width="48" height="48" />
            ) : (
              <i>{maker.name[0]}</i>
            )}
            <span className="detail-maker-identity">
              <strong>{maker.name}</strong>
              <small><MapPin size={15} aria-hidden="true"/> {maker.city}</small>
            </span>
            </span>
            <span className="detail-maker-action spot-link">دیدن فروشگاه <ChevronLeft aria-hidden="true"/></span>
          </Link>
          </div>
          {l.status === "unavailable" && (
            <p>عرضهٔ این محصول موقتاً متوقف شده است.</p>
          )}
          <div className={"actions detail-actions" + (owner ? " detail-owner-actions" : "")}>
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
