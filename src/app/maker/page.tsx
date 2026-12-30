"use client";
import { Photo, makerPortrait } from "@/components/photo";
import { RouteEmpty } from "@/components/controls";
import Link from "@/components/navigation-feedback";
import { useSearchParams } from "next/navigation";
import { useMarket } from "../providers";
import { Products } from "@/components/product-card";
import { Back } from "@/components/shell";
import { MapPin, Package } from "lucide-react";
import { fa } from "@/domain/format";
export default function Maker() {
  const { data } = useMarket(),
    id = useSearchParams().get("id"),
    m = data.makers.find((m) => m.id === id);
  const items = data.listings.filter((l) => l.makerId === id);
  return (
    <div className="maker-page">
      {m && <div className="row maker-navigation"><Back /><Link className="section-link" href="/makers/">همه سازنده‌ها</Link></div>}
      {m ? (
        <>
          <section className="maker-profile">
            {makerPortrait(m.photo, m.id) ? (
              <Photo photo={makerPortrait(m.photo, m.id)!} width="88" height="88" alt="" />
            ) : (
              <i aria-hidden="true">{m.name[0]}</i>
            )}
            <div className="maker-profile-copy">
              <h1>{m.name}</h1>
              <div className="maker-profile-meta">
                <span>
                  <MapPin aria-hidden="true" />
                  {m.city}
                </span>
                <span>
                  <Package aria-hidden="true" />
                  {fa(items.filter((l) => l.status === "active").length)} محصول
                  فعال
                </span>
              </div>
            </div>
            {m.bio && <div className="maker-story"><span>درباره سازنده</span><p className="maker-profile-bio">{m.bio}</p></div>}
          </section>
          {!items.some((l) => l.status === "active") && (
            <div className="maker-no-products">فعلاً محصول فعالی ندارد. محصولات سازندگان دیگر را ببینید.</div>
          )}
          <section aria-labelledby="maker-products-title">
            <div className="maker-products-heading"><h2 id="maker-products-title">محصولات سازنده</h2></div>
            <Products items={items} />
          </section>
        </>
      ) : (
        <RouteEmpty title="سازنده پیدا نشد" description="این فروشگاه در دسترس نیست. می‌توانید سازنده‌های دیگر را پیدا کنید." action="همه سازنده‌ها" href="/makers/" />
      )}
      {m && <div className="maker-bottom-action"><Link className="section-link" href="/browse/">همه محصولات</Link></div>}
    </div>
  );
}
