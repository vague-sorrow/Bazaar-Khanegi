"use client";
import Link from "@/components/navigation-feedback";
import { ChevronLeft, MapPin, Store } from "lucide-react";
import { Photo, makerPortrait } from "@/components/photo";
import { fa } from "@/domain/format";
import type { Maker, Listing } from "@/domain/types";

const focusMakers = ["M03", "M02", "M01"];
export function orderMakers(makers: Maker[], preferPortrait = false) {
  const rank = (id: string) => {
    const index = focusMakers.indexOf(id);
    return index < 0 ? focusMakers.length : index;
  };
  return [...makers].sort((a, b) => (preferPortrait ? Number(!!makerPortrait(b.photo,b.id)) - Number(!!makerPortrait(a.photo,a.id)) : 0) || rank(a.id) - rank(b.id));
}

export function MakerSpotGrid({
  makers,
  items,
  directory = false,
}: {
  makers: Maker[];
  items: Listing[];
  directory?: boolean;
}) {
  return (
    <div className={"maker-spot-grid" + (directory ? " expanded" : "")} id="maker-spot-grid">
      {makers.map((m) => {
        const makerItems = items.filter((l) => l.makerId === m.id);
        const samples = makerItems.slice(0, 3);
        const portrait = makerPortrait(m.photo, m.id);
        const makerHref = "/maker/?id=" + m.id;
        return (
          <article className="maker-spot" key={m.id}>
            <div className="spot-info">
              <Link className="spot-identity" href={makerHref} aria-label={"آشنایی با " + m.name}>
                {portrait ? (
                  <Photo className="spot-avatar" photo={portrait} width="64" height="64" alt="" />
                ) : (
                  <span className="spot-avatar" aria-hidden="true">{m.name[0]}</span>
                )}
                <div>
                  <h3>{m.name}</h3>
                  <div className="spot-meta">
                    <span className="spot-city">
                      <MapPin aria-hidden="true" />{m.city}
                    </span>
                    <span className="spot-count">{fa(makerItems.length)} محصول</span>
                  </div>
                </div>
              </Link>
              {m.bio && <p className="spot-bio">{m.bio}</p>}
            </div>
            <div className="spot-gallery" data-count={samples.length} aria-label={"ویترین " + m.name}>
              {samples.map(product => (
                <Link className="spot-photo" key={product.id} href={"/listing/?id=" + product.id}
                  aria-label={"مشاهده " + product.title}>
                  <Photo photo={product.photos[0]} listingId={product.id} width="380" height="380"
                    loading="lazy" alt="" />
                </Link>
              ))}
              {!samples.length && (
                <div className="spot-empty">
                  <Store aria-hidden="true" />
                  <span>هنوز محصول فعالی در ویترین نیست</span>
                </div>
              )}
            </div>
            <div className="spot-footer">
              <Link className="spot-link" aria-label={"دیدن فروشگاه " + m.name} href={makerHref}>
                دیدن فروشگاه <ChevronLeft aria-hidden="true" />
              </Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}
