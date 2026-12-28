"use client";
import Link from "@/components/navigation-feedback";
import { ChevronLeft, MapPin } from "lucide-react";
import { Photo, makerPortrait } from "@/components/photo";
import { fa } from "@/domain/format";
import { units } from "@/domain/categories";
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
    <div
      className={"maker-spot-grid" + (directory ? " expanded" : "")}
      id="maker-spot-grid"
    >
      {makers.map((m) => {
        const makerItems = items.filter((l) => l.makerId === m.id);
        const product = makerItems[0];
        const portrait = makerPortrait(m.photo, m.id);
        return (
          <article className="maker-spot" key={m.id}>
            {product ? (
              <Link
                className="spot-photo"
                href={"/listing/?id=" + product.id}
                aria-label={"مشاهده " + product.title}
              >
                <Photo
                  photo={product.photos[0]} listingId={product.id}
                  small
                  width="160"
                  height="160"
                  loading="lazy"
                  alt=""
                />
              </Link>
            ) : (
              <div className="spot-photo spot-placeholder" aria-hidden="true">
                {portrait ? (
                  <Photo photo={portrait} width="160" height="160" alt="" />
                ) : (
                  m.name[0]
                )}
              </div>
            )}
            <div className="spot-info">
              <div className="spot-identity">
                {portrait ? (
                  <Photo
                    className="spot-avatar"
                    photo={portrait}
                    width="36"
                    height="36"
                    alt=""
                  />
                ) : (
                  <span className="spot-avatar" aria-hidden="true">
                    {m.name[0]}
                  </span>
                )}
                <div>
                  <h3>{m.name}</h3>
                  <div className="spot-meta">
                    <span className="spot-city">
                      <MapPin aria-hidden="true" />
                      {m.city}
                    </span>
                    <span className="spot-count">
                      {fa(makerItems.length)} محصول
                    </span>
                  </div>
                </div>
              </div>
              {m.bio && <p className="spot-bio">{m.bio}</p>}
              {product ? (
                <div className="spot-product">
                  <span className="spot-product-label">
                    از محصولات این سازنده
                  </span>
                  <strong className="spot-product-title">
                    {product.title}
                  </strong>
                  <div className="spot-price">
                    {product.price.kind === "negotiable" ? (
                      <strong>قیمت توافقی</strong>
                    ) : (
                      <>
                        <strong>
                          {(product.price.kind === "from" ? "از " : "") +
                            fa(product.price.amount!)}
                        </strong>
                        <small>تومان / {units[product.unit]}</small>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <p className="spot-bio">فعلاً محصول فعالی ندارد.</p>
              )}
              <Link
                className="spot-link"
                aria-label={"مشاهده محصولات " + m.name}
                href={"/maker/?id=" + m.id}
              >
                مشاهده محصولات <ChevronLeft aria-hidden="true" />
              </Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}
