import "./description.css";
import { Fragment } from "react";
import { Check, Minus } from "lucide-react";
import { labels, units } from "@/domain/categories";
import { light } from "@/domain/catalog";
import { fa } from "@/domain/format";
import type { Attributes, Listing } from "@/domain/types";
function display(a: Attributes, k: keyof Attributes) {
  const v = a[k];
  if (k === "allergens")
    return a.allergens?.status === "present"
      ? a.allergens.names.join("، ")
      : a.allergens?.status === "none"
        ? "نبود به اعلام سازنده"
        : "اطلاعات آلرژن اعلام نشده";
  if (k === "light" && a.light) return light[a.light];
  if (k === "dimensions" && a.dimensions) {
    const d = a.dimensions;
    return (
      [
        d.length && "طول " + fa(d.length),
        d.width && "عرض " + fa(d.width),
        d.height && "ارتفاع " + fa(d.height),
      ]
        .filter(Boolean)
        .join("، ") + " سانتی‌متر"
    );
  }
  if (k === "readyDate" && a.readyDate)
    return new Date(a.readyDate + "T12:00").toLocaleDateString("fa-IR");
  if (typeof v === "boolean") return v ? "دارد" : "ندارد";
  if (typeof v === "number") return fa(v);
  if (Array.isArray(v))
    return v.map((x) => (typeof x === "number" ? fa(x) : x)).join(k === "age" ? " تا " : "، ");
  if (typeof v === "object" && "value" in v) return fa(v.value) + " " + units[v.unit];
  return String(v);
}
export function Description({ item: l }: { item: Listing }) {
  const fields = { ...l.attrs };
  if (/^(food|cake)\./.test(l.leaf)) fields.allergens ??= { status: "unknown" };
  return (
    <div className="product-description">
      <section className="product-description-about">
        <h3>درباره محصول</h3>
        <p>{l.description}</p>
        <div className="product-personalization" data-available={Boolean(l.personalization)}>
          <div className="product-personalization-heading">
            <strong>امکان شخصی‌سازی</strong>
            <span className="product-personalization-state">
              {l.personalization ? <Check size={15} aria-hidden="true"/> : <Minus size={15} aria-hidden="true"/>}
              {l.personalization ? "دارد" : "ندارد"}
            </span>
          </div>
          {l.personalization && <p>{l.personalization}</p>}
        </div>
      </section>
      <section className="product-description-specs">
        <h3>مشخصات محصول</h3>
        <dl>
        {(Object.keys(fields) as (keyof Attributes)[]).map((k) => (
          <Fragment key={k}>
            <dt>{labels[k]}</dt>
            <dd>
              <bdi>{display(fields, k)}</bdi>
            </dd>
          </Fragment>
        ))}
        </dl>
        <small className="product-description-note">
          زمان آماده‌سازی شامل زمان ارسال نیست. مشخصات و هشدارها را سازنده اعلام کرده است.
        </small>
      </section>
    </div>
  );
}
