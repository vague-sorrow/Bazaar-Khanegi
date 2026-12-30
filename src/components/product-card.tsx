"use client";
import { Photo, makerPortrait } from "./photo";
import Link from "@/components/navigation-feedback";
import { Heart, MapPin, Clock3 } from "lucide-react";
import { useMarket } from "@/app/providers";
import type { Listing } from "@/domain/types";
import { units } from "@/domain/categories";
import { prices, supply } from "@/domain/catalog";
import { fa } from "@/domain/format";
export function Price({ item: l }: { item: Pick<Listing, "unit" | "price"> }) {
  return (
    <strong className="price">
      {prices[l.price.kind]} {l.price.amount && fa(l.price.amount) + " تومان"} /{" "}
      {units[l.unit]}
    </strong>
  );
}
export function Terms({
  item: l,
}: {
  item: Pick<Listing, "prep" | "supply"> & Partial<Pick<Listing, "status">>;
}) {
  return (
    <div className="terms">
      {l.status === "unavailable" && <b className="badge">ناموجود</b>}
      {l.status !== "unavailable" && (
        <span className="supply-tag" data-supply={l.supply}>
          {l.supply === "ready" && !l.prep ? "آماده تحویل" : supply[l.supply]}
        </span>
      )}
      {l.prep && (
        <span className="prep-tag">
          <Clock3 size={14} aria-hidden="true" />
          <span>{fa(l.prep.value)}{l.prep.unit === "day" ? " روز" : " ساعت"}<span className="prep-explanation"> آماده‌سازی</span></span>
        </span>
      )}
      {!l.prep && l.supply === "custom" && l.status !== "unavailable" && (
        <span>آماده تحویل</span>
      )}
    </div>
  );
}
export function Save({ id }: { id: string }) {
  const { data, act, busy } = useMarket(),
    saved = data.saved.includes(id);
  return (
    <button
      className="save"
      disabled={busy}
      aria-pressed={saved}
      aria-label={saved ? "حذف از ذخیره‌ها" : "ذخیره آگهی"}
      onClick={() => act({ type: "save", id, on: !saved })}
    >
      <Heart fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
export function CardPrice({
  item: l,
}: {
  item: Pick<Listing, "unit" | "price">;
}) {
  return (
    <div className="card-price">
      <strong>
        {l.price.kind === "negotiable"
          ? "قیمت توافقی"
          : (l.price.kind === "from" ? "از " : "") + fa(l.price.amount!)}
      </strong>
      <span>
        {l.price.kind === "negotiable" ? "" : "تومان / "}
        {units[l.unit]}
      </span>
    </div>
  );
}
export function CardOffer({ item }: { item: Listing }) {
  return <div className="card-offer"><CardPrice item={item}/><Terms item={item}/></div>;
}
export function Products({ items }: { items: Listing[] }) {
  const { data } = useMarket();
  return (
    <div className="products">
      {items.map((l) => {
        const maker = data.makers.find((m) => m.id === l.makerId);
        return (
          <article className="market-product-card" key={l.id}>
            <Link href={"/listing/?id=" + l.id} id={"card-" + l.id}>
              <Photo
                loading="lazy"
                photo={l.photos[0]} listingId={l.id}
                small
                width="380"
                height="380"
                alt=""
                onError={(e) => (e.currentTarget.alt = l.title)}
              />
              <h3>{l.title}</h3>
            </Link>
            <Save id={l.id} />
            <div className="card-meta">
              <Link
                className="maker card-maker"
                href={"/maker/?id=" + l.makerId}
              >
                {maker && makerPortrait(maker.photo, maker.id) && (
                  <Photo
                    photo={makerPortrait(maker.photo, maker.id)!}
                    width="28"
                    height="28"
                    alt=""
                    style={{ width: 28, height: 28, borderRadius: "50%" }}
                  />
                )}
                <span className="maker-name">{maker?.name}</span>
                <span className="maker-city">
                  <MapPin aria-hidden="true" />
                  {l.city}
                </span>
              </Link>
              <CardOffer item={l} />
            </div>
          </article>
        );
      })}
    </div>
  );
}
