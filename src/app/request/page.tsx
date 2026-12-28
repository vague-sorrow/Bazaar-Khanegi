"use client";
import { Field, PrimaryButton } from "@/components/controls";
import {
  ArrowRight,
  ChevronLeft,
  Check,
  PackageCheck,
  CalendarDays,
  ClipboardList,
} from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { useMarketRouter as useRouter } from "@/components/navigation-feedback";
import Link from "@/components/navigation-feedback";
import { useMarket } from "../providers";
import { SignIn } from "@/features/listings/controls";
import { Summary, cardUrl } from "@/features/inbox/shared";
import { Photo } from "@/components/photo";
import { Price, Terms } from "@/components/product-card";
import { units, labels } from "@/domain/categories";
import { deliveries } from "@/domain/catalog";
import { isoDate } from "@/domain/draft";
import { persianDigits } from "@/domain/format";
import { isOpen, optionKeys, reviewRequest } from "@/domain/request";
import type { Listing, RequestValues } from "@/domain/types";
import "./request.css";
export default function Request() {
  const { data, temporary } = useMarket(),
    p = useSearchParams(),
    id = p.getAll("listing").length === 1 ? p.get("listing") : null,
    router = useRouter();
  const l = data.listings.find((l) => l.id === id);
  const receipt = data.chatResults.find(
    (r) => r.kind === "request" && r.target === id,
  );
  const card =
    data.cards.find((c) => c.id === receipt?.result) ??
    data.cards.find(
      (c) =>
        c.snapshot.listingId === id &&
        c.snapshot.buyerId === data.account?.id &&
        isOpen(c.status),
    );
  useEffect(() => {
    if (card) {
      if (receipt && !temporary)
        try {
          sessionStorage.removeItem("request." + data.account!.id + "." + id);
        } catch {}
      router.replace(cardUrl(card));
    }
  }, [card?.id]);
  if (!data.account && l) return <SignIn intent={"request&id=" + l.id} />;
  if (card) return <Link href={cardUrl(card)}>مشاهده درخواست ثبت‌شده</Link>;
  if (!l || l.status !== "active" || data.account?.makerId === l.makerId)
    return (
      <div className="panel">
        ثبت درخواست برای این آگهی ممکن نیست.
        <Link className="section-link" href="/browse/">
          همه محصولات
        </Link>
      </div>
    );
  return <Form key={data.account!.id + l.id} l={l} />;
}
function Form({ l }: { l: Listing }) {
  const { data, busy, act, temporary } = useMarket(),
    account = data.account!,
    maker = data.makers.find((m) => m.id === l.makerId)!;
  const key = "request." + account.id + "." + l.id;
  const [base, setBase] = useState(l),
    [review, setReview] = useState(false),
    [show, setShow] = useState(false),
    issues = useRef<HTMLDivElement>(null);
  const pending = data.pending.find(
    (x) => x.action.type === "request" && x.action.id === l.id,
  );
  const [fields, set] = useState<Record<string, string>>(() => {
    if (!temporary)
      try {
        const saved = JSON.parse(sessionStorage.getItem(key) || "null");
        if (saved && Object.values(saved).every((x) => typeof x === "string"))
          return saved;
      } catch {}
    return {};
  });
  function change(k: string, v: string) {
    const next = { ...fields, [k]: v };
    set(next);
    if (!temporary)
      try {
        sessionStorage.setItem(key, JSON.stringify(next));
      } catch {}
  }
  const options: Record<string, string> = {};
  for (const k of optionKeys) {
    const list = l.attrs[k];
    if (list)
      options[k] =
        list.length === 1 ? list[0] : list.includes(fields[k]) ? fields[k] : "";
  }
  const v: RequestValues = {
    quantity: fields.quantity || "",
    delivery: (l.delivery.length === 1
      ? l.delivery[0]
      : fields.delivery || "") as RequestValues["delivery"],
    options,
    personal: l.personalization ? fields.personal || "" : "",
    note: fields.note || "",
    date: fields.date?.trim() ? isoDate(fields.date) || "invalid" : "",
  };
  const { errors, total, warning } = reviewRequest(l, v);
  const invalid = Object.keys(errors).length > 0;
  const changed = base.version !== l.version;
  const [reviewMaker, setReviewMaker] = useState(maker.name);
  const renamed = reviewMaker !== maker.name;
  const hint = warning && (
    <p role="status">زمان پیشنهادی نیاز به هماهنگی دارد</p>
  );
  function error(k: string) {
    return (show || fields[k]) && errors[k] ? (
      <small role="alert">{errors[k]}</small>
    ) : null;
  }
  const reviewPage = review && !renamed && !changed && !invalid;
  return (
    <section className="work orderForm request-workspace">
      <Link href={"/listing/?id=" + l.id} className="request-back">
        <ArrowRight size={19} aria-hidden="true" /> بازگشت به آگهی
      </Link>
      <div className="request-heading">
        <h1>{reviewPage ? "مرور درخواست" : "درخواست سفارش"}</h1>
        <p>
          {reviewPage
            ? "جزئیات را بررسی کنید و در صورت درست بودن درخواست را ثبت کنید."
            : "تعداد، روش تحویل و توضیحات سفارش را مشخص کنید."}
        </p>
      </div>
      <ol className="request-steps" aria-label="مراحل درخواست">
        <li aria-current={!reviewPage ? "step" : undefined}>
          <span>
            {reviewPage ? <Check size={18} aria-hidden="true" /> : "۱"}
          </span>{" "}
          اطلاعات سفارش
        </li>
        <li aria-current={reviewPage ? "step" : undefined}>
          <span>۲</span> بررسی نهایی
        </li>
      </ol>
      {renamed && (
        <p role="alert">
          نام سازنده از {reviewMaker} به {maker.name} تغییر کرده است.
        </p>
      )}
      {changed && (
        <div role="alert">
          شرایط آگهی تغییر کرده است. دوباره بررسی کنید.
          {[base, l].map((item, i) => (
            <div key={item.version}>
              {i ? "اکنون" : "قبلاً"} · {item.title} · <Terms item={item} />
              <Price item={item} /> ·{" "}
              {item.delivery.map((d) => deliveries[d]).join("، ")} ·{" "}
              {optionKeys.flatMap((k) => item.attrs[k] || []).join("، ")}
            </div>
          ))}
        </div>
      )}
      {reviewPage ? (
        <div className="request-review-panel">
          <h2>
            <ClipboardList size={21} aria-hidden="true" /> جزئیات درخواست
          </h2>
          <Summary
            s={{
              ...v,
              total,
              listingId: l.id,
              buyerId: account.id,
              buyer: account.displayName,
              maker: maker.name,
              title: l.title,
              unit: l.unit,
              prep: l.prep,
              price: l.price,
              supply: l.supply,
              makerId: l.makerId,
            }}
          />
          {hint}
          <p className="request-note">
            ثبت درخواست تعهد خرید یا پرداخت ایجاد نمی‌کند.
          </p>
          <div className="actions request-review-actions">
            <button
              onClick={() => {
                setReview(false);
                scrollTo(0, 0);
              }}
            >
              اصلاح
            </button>
            <PrimaryButton
              pending={busy}
              disabled={busy || !!pending}
              onClick={() =>
                act({ type: "request", id: l.id, version: l.version, ...v })
              }
            >
              ثبت درخواست سفارش
            </PrimaryButton>
          </div>
        </div>
      ) : (
        <>
          <div className="entry headProduct request-product">
            <Photo photo={l.photos[0]} listingId={l.id} small width="96" height="96" alt="" />
            <div className="request-product-info">
              <h2>{l.title}</h2>
              <p>{maker.name}</p>
              <div className="request-product-price">
                <Price item={l} />
              </div>
              <Terms item={l} />
            </div>
          </div>
          {show && invalid && (
            <div className="issues" ref={issues} tabIndex={-1}>
              {Object.entries(errors).map(([k, msg]) => (
                <a key={k} href={"#" + k}>
                  {msg}
                </a>
              ))}
            </div>
          )}
          <fieldset className="stage" disabled={busy || !!pending}>
            <div className="request-field-group">
              <h2>
                <PackageCheck size={21} aria-hidden="true" /> مشخصات سفارش
              </h2>
              <div className="columns">
                <Field>
                  مقدار ({units[l.unit]})
                  <input
                    id="quantity"
                    inputMode="decimal"
                    value={persianDigits(v.quantity)}
                    onChange={(e) => change("quantity", persianDigits(e.target.value))}
                  />
                  {error("quantity")}
                </Field>
                <Field>
                  روش تحویل
                  <select
                    id="delivery"
                    value={v.delivery}
                    onChange={(e) => change("delivery", e.target.value)}
                  >
                    {l.delivery.length > 1 && (
                      <option value="">انتخاب کنید</option>
                    )}
                    {l.delivery.map((d) => (
                      <option key={d} value={d}>
                        {deliveries[d]}
                      </option>
                    ))}
                  </select>
                  {error("delivery")}
                </Field>
                {optionKeys.map(
                  (k) =>
                    l.attrs[k] && (
                      <Field key={k}>
                        {labels[k]}
                        <select
                          id={k}
                          value={options[k]}
                          onChange={(e) => change(k, e.target.value)}
                        >
                          {l.attrs[k]!.length > 1 && (
                            <option value="">انتخاب کنید</option>
                          )}
                          {l.attrs[k]!.map((x) => (
                            <option key={x} value={x}>{persianDigits(x)}</option>
                          ))}
                        </select>
                        {error(k)}
                      </Field>
                    ),
                )}
              </div>
            </div>
            <div className="request-field-group">
              <h2>
                <CalendarDays size={21} aria-hidden="true" /> زمان و توضیحات
                سفارش
              </h2>
              {l.personalization && (
                <Field>
                  شخصی‌سازی (اختیاری) · {l.personalization}
                  <input
                    dir="auto"
                    value={v.personal}
                    onChange={(e) => change("personal", e.target.value)}
                  />
                </Field>
              )}
              <Field>
                تاریخ مطلوب شمسی (اختیاری) · سال/ماه/روز
                <input
                  id="date"
                  dir="ltr"
                  placeholder="۱۴۰۶/۰۱/۱۵"
                  value={persianDigits(fields.date || "")}
                  onChange={(e) => change("date", persianDigits(e.target.value))}
                />
                {error("date")}
              </Field>
              {hint}
              <Field>
                یادداشت (اختیاری)
                <textarea
                  dir="auto"
                  value={v.note}
                  onChange={(e) => change("note", e.target.value)}
                />
              </Field>
            </div>
            <div className="request-total">
              {!errors.quantity && (
                <strong>
                  {total === null
                    ? "نیازمند هماهنگی با سازنده"
                    : (l.price.kind === "from" ? "حداقل برآورد" : "مبلغ کالا") +
                      " · " +
                      total.toLocaleString("fa-IR") +
                      " تومان"}
                </strong>
              )}
              <small>این درخواست تعهد خرید یا پرداخت ایجاد نمی‌کند.</small>
            </div>
            <PrimaryButton
              onClick={() => {
                setShow(true);
                if (invalid) {
                  requestAnimationFrame(() => issues.current?.focus());
                  return;
                }
                setReviewMaker(maker.name);
                setBase(l);
                setReview(true);
                scrollTo(0, 0);
              }}
            >
              مرور درخواست <ChevronLeft size={19} aria-hidden="true" />
            </PrimaryButton>
          </fieldset>
        </>
      )}
      <div className="request-footer">
        <div>
          <Link
            href={"/listing/?id=" + l.id}
            onClick={() => {
              if (!temporary)
                try {
                  sessionStorage.removeItem(key);
                } catch {}
            }}
          >
            انصراف
          </Link>
        </div>
      </div>
    </section>
  );
}
