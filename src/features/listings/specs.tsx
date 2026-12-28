import { labels, required, units } from "@/domain/categories";
import { deliveries, prices, supply, light } from "@/domain/catalog";
import { axes, category, keys } from "@/domain/draft";
import type { Attributes, Draft } from "@/domain/types";
import { fields, ListingCityField } from "./controls";
import { NotebookPen, Tags, Truck, ListChecks, Info } from "lucide-react";
export function Specs({
  draft,
  update,
  errors,
}: {
  draft: Draft;
  update: (d: Draft) => void;
  errors: Record<string, string>;
}) {
  const f = draft.fields,
    c = category(f.leaf)!;
  const field = fields(
    f,
    (v) => {
      if (v.kind === "negotiable") delete v.amount;
      if (v.supply === "custom" && v.prepUnit === "now") v.prepUnit = "day";
      if (v.prepUnit === "now") delete v.prep;
      if (v.personal !== "yes") {
        delete v.personalization;
        delete v.design;
      }
      if (v.allergens !== "present") delete v.names;
      update({ ...draft, fields: v });
    },
    errors,
  );
  const mandatory = required(c, f.leaf, f.smallParts === "true");
  function attr(k: string) {
    const label =
      labels[k as keyof Attributes] + (mandatory.includes(k) ? " *" : "");
    switch (k) {
      case "dimensions":
        return (
          <fieldset key={k} id={k} tabIndex={-1}>
            <legend>{label} (سانتی‌متر)</legend>
            <div className="columns">
              {Object.entries(axes).map(([a, t]) => field(a, t))}
            </div>
            {errors[k] && <p role="alert">{errors[k]}</p>}
          </fieldset>
        );
      case "weight":
      case "volume":
        return (
          <div key={k} className="columns">
            {field(k, label)}
            {field(
              k + "Unit",
              "واحد " + label,
              k === "weight"
                ? { g: units.g, kg: units.kg }
                : { ml: units.ml, l: units.l },
            )}
          </div>
        );
      case "age":
        return field(
          k,
          label,
          undefined,
          "کمترین و بیشترین سن به ماه، مثلاً ۱۲، ۳۶",
        );
      case "smallParts":
        return field(k, label, {
          "": "انتخاب کنید",
          true: "دارد",
          false: "ندارد",
        });
      case "allergens":
        return (
          <div key={k} className="editor-conditional-fields">
            {field(k, label, {
              "": "اعلام نشده",
              unknown: "نامشخص",
              none: "ندارد (به اعلام شما)",
              present: "دارد",
            })}
            {f.allergens === "present" && (
              <div className="editor-conditional-detail">
                {field("names", "مواد آلرژی‌زا *", undefined, "با ویرگول جدا کنید")}
              </div>
            )}
          </div>
        );
      case "light":
        return field(k, label, { "": "انتخاب کنید", ...light });
      case "readyDate":
        return field(k, label, undefined, "تاریخ شمسی · سال/ماه/روز");
      case "color":
      case "size":
      case "flavor":
      case "scent":
        return field(k, label, undefined, "گزینه‌ها را با ویرگول جدا کنید");
      default:
        return field(k, label);
    }
  }
  return (
    <>
      <div className="editor-group">
        <div className="editor-group-heading">
          <NotebookPen size={22} aria-hidden="true" />
          <div>
            <h3>اطلاعات اصلی</h3>
            <p>
              {c.title} / {c.children[f.leaf]} · موارد ستاره‌دار الزامی‌اند
            </p>
          </div>
        </div>
        <div className="editor-main-info-grid">
          {field("title", "عنوان *")}
          {field("description", "توضیحات *", "long")}
        </div>
      </div>
      <div className="editor-group">
        <div className="editor-group-heading">
          <Tags size={22} aria-hidden="true" />
          <div>
            <h3>قیمت و آماده‌سازی</h3>
            <p>شرایط فروش و زمان آماده شدن محصول</p>
          </div>
        </div>
        <div className="editor-price-grid">
          {field("supply", "نوع تأمین *", supply)}
          {field("kind", "نوع قیمت *", {
            ...prices,
            from: "شروع از مبلغ مشخص",
          })}
          {f.kind !== "negotiable" && field("amount", "مبلغ به تومان *")}
        </div>
        <div className="editor-price-grid">
          {field(
            "unit",
            "واحد فروش *",
            Object.fromEntries(c.units.map((u) => [u, units[u]])),
          )}
          {field(
            "prepUnit",
            "آماده‌سازی *",
            f.supply === "ready"
              ? { now: "آماده تحویل", day: "روز", hour: "ساعت" }
              : { day: "روز", hour: "ساعت" },
          )}
          {f.prepUnit !== "now" &&
            field(
              "prep",
              "زمان آماده‌سازی *",
              undefined,
              f.prepUnit === "day" ? "۱ تا ۳۶۵ روز" : "۱ تا ۸۷۶۰ ساعت",
            )}
        </div>

      </div>
      <div className="editor-group">
        <div className="editor-group-heading">
          <Truck size={22} aria-hidden="true" />
          <div>
            <h3>تحویل و سفارش</h3>
            <p>امکاناتی که مشتری هنگام سفارش دارد</p>
          </div>
        </div>
        <div className="editor-delivery-layout">
          <div className="editor-city-row">
            <ListingCityField
              id="city"
              label="شهر عرضه *"
              value={f.city || ""}
              onChange={(city) => update({ ...draft, fields: { ...f, city } })}
              error={errors.city}
            />
          </div>
          {field(
            "personal",
            "امکان شخصی‌سازی" + (f.supply === "custom" ? " *" : ""),
            { "": "انتخاب کنید", yes: "دارد", no: "ندارد" },
          )}
          <fieldset className="editor-delivery-methods">
            <legend>روش تحویل *</legend>
            <div className="actions">
              {Object.entries(deliveries).map(([k, t]) => field(k, t, "check"))}
            </div>
          </fieldset>
          {f.personal === "yes" &&
            <div className="editor-delivery-detail">{field("personalization", "گزینه‌ها و محدودیت‌ها *", "long")}</div>}
        </div>
      </div>
      <div className="editor-group">
        <div className="editor-group-heading">
          <ListChecks size={22} aria-hidden="true" />
          <div>
            <h3>ویژگی‌های محصول</h3>
            <p>جزئیات مخصوص همین دسته</p>
          </div>
        </div>
        <p>
          همه ترکیب‌ها باید با قیمت و شرایط یکسان قابل عرضه باشند. برای شرایط
          متفاوت آگهی جدا ثبت کنید.
        </p>
        {c.one.length > 0 && (
          <div className="editor-required-group" role="note">
            <span className="editor-required-label"><Info size={17} aria-hidden="true"/><strong>حداقل یکی از این موارد الزامی است *</strong></span>
            <span className="editor-required-options">
              {c.one.map(k => <span key={k}>{labels[k as keyof Attributes]}</span>)}
            </span>
          </div>
        )}
        <div className="editor-attributes-grid">
          {keys(f).map(k => <div key={k} className={"editor-attribute" + (["dimensions","weight","volume","allergens"].includes(k) ? " editor-attribute-wide" : "")}>{attr(k)}</div>)}
          {field("gift", "مناسب هدیه", "check")}
        </div>
      </div>
    </>
  );
}
