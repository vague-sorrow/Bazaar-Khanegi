"use client";
import { ActivityFeedback } from "@/components/navigation-feedback";
import { PrimaryButton } from "@/components/controls";
import { SearchSelect } from "@/components/search-select";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  ImagePlus,
  Layers3,
  MapPin,
  ScrollText,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import "./listing-editor.css";
import { useEffect, useRef, useState } from "react";
import Link from "@/components/navigation-feedback";
import { useSearchParams, usePathname } from "next/navigation";
import { useMarketRouter as useRouter } from "@/components/navigation-feedback";
import { useMarket } from "@/app/providers";
import type { Draft, Listing } from "@/domain/types";
import { blank, changeLeaf, review, category } from "@/domain/draft";
import { categories, labels, units } from "@/domain/categories";
import { fa } from "@/domain/format";
import { deliveries, prices, supply, light } from "@/domain/catalog";
import { spaceError } from "@/domain/photos";
import { Description } from "@/components/description";
import { Photo } from "@/components/photo";
import { CardOffer } from "@/components/product-card";
import { cityLocation } from "@/domain/locations";
import {
  ErrorList,
  Images,
  Result,
  SignIn,
  fields,
  useWarning,
  type Files,
} from "./controls";
import { Specs } from "./specs";
const stages = ["دسته و عکس", "مشخصات و تحویل", "پیش‌نمایش و انتشار"];
const stageHints = [
  "دسته محصول را انتخاب کنید و دست‌کم یک عکس اضافه کنید.",
  "اطلاعات فروش و روش تحویل را مشخص کنید.",
  "آگهی را یک‌بار مرور کنید و سپس منتشر کنید.",
];
const leafOptions = Object.fromEntries(
  categories.flatMap((c) => Object.entries(c.children)),
);
const leafDetails = Object.fromEntries(
  categories.flatMap((c) => Object.keys(c.children).map((id) => [id, c.title])),
);

const fieldTitles: Record<string, string> = {
  ...labels,
  ...deliveries,
  title: "عنوان",
  description: "توضیح",
  city: "شهر عرضه",
  leaf: "زیردسته",
  kind: "نوع قیمت",
  unit: "واحد فروش",
  amount: "مبلغ",
  supply: "نوع تأمین",
  prep: "زمان آماده‌سازی",
  prepUnit: "واحد زمان",
  personal: "شخصی‌سازی",
  personalization: "محدودیت‌ها",
  gift: "هدیه",
  length: "طول",
  width: "عرض",
  height: "ارتفاع",
  weightUnit: "واحد وزن",
  volumeUnit: "واحد حجم",
  names: "مواد آلرژی‌زا",
  name: "نام کسب‌وکار",
  bio: "معرفی",
  makerCity: "شهر پروفایل",
};
const options: Record<string, string> = {
  ...units,
  ...supply,
  ...prices,
  ...light,
  day: "روز",
  hour: "ساعت",
  now: "آماده تحویل",
  yes: "بله",
  no: "خیر",
  true: "دارد",
  false: "ندارد",
  unknown: "نامشخص",
  present: "دارد",
  none: "ندارد",
};
function comparison(key: string, value: string) {
  if (!value) return "خالی";
  if (key === "leaf") return category(value)?.children[value] ?? "نامعتبر";
  if (
    [
      "kind",
      "unit",
      "supply",
      "prepUnit",
      "personal",
      "gift",
      "local",
      "post",
      "pickup",
      "light",
      "weightUnit",
      "volumeUnit",
      "smallParts",
      "allergens",
    ].includes(key) &&
    Object.hasOwn(options, value)
  )
    return options[value];
  return value;
}
export function Editor() {
  const { data } = useMarket(),
    p = useSearchParams(),
    editing = usePathname() === "/edit/",
    id = p.get(editing ? "id" : "draft");
  if (!data.account)
    return (
      <SignIn
        intent={
          (editing ? "edit" : "publish") +
          (id !== null
            ? "&" + (editing ? "id" : "draft") + "=" + encodeURIComponent(id)
            : "")
        }
      />
    );
  return (
    <Load
      key={data.account.id + "-" + (editing ? id : "new")}
      editing={editing}
      id={id}
    />
  );
}
function Load({ editing, id }: { editing: boolean; id: string | null }) {
  const { data, drafts } = useMarket();
  const [initial, set] = useState(() =>
    editing
      ? data.drafts.find((d) => d.listingId === id)
      : id === null
        ? blank(data.account!.id)
        : data.drafts.find((d) => !d.listingId && d.id === id),
  );
  const [error, fail] = useState(false);
  const submitted = useRef(
    data.pending.some(
      (p) => p.action.type === "publish" && p.action.id === initial?.id,
    ),
  );
  const loadedResult = useRef(
    data.unseen.find((r) => r.target === id || (editing && r.result === id)),
  );
  const authorized =
    editing &&
    data.listings.some(
      (l) => l.id === id && l.makerId === data.account?.makerId,
    );
  useEffect(() => {
    if (
      !initial &&
      authorized &&
      id &&
      !data.unseen.some((r) => r.result === id)
    ) {
      let alive = true;
      drafts.edit(id).then(
        (d) => {
          if (alive) set(d);
        },
        () => {
          if (alive) fail(true);
        },
      );
      return () => {
        alive = false;
      };
    }
  }, [id, authorized, initial]);
  const result =
    loadedResult.current ??
    data.unseen.find(
      (r) => submitted.current && r.target === (initial?.id || id),
    );
  if (result) return <Result {...result} />;
  if (!initial)
    return (
      <section className="panel">
        {authorized && !error
          ? "در حال خواندن پیش‌نویس…"
          : "این مورد در دسترس شما نیست."}
        <Link href="/mine/">آگهی‌های من</Link>
      </section>
    );
  return <Form initial={initial} submitted={submitted} />;
}
function Form({
  initial,
  submitted,
}: {
  initial: Draft;
  submitted: React.MutableRefObject<boolean>;
}) {
  const { data, drafts, act, busy, uncertain } = useMarket(),
    router = useRouter();
  const [d, set] = useState(initial),
    [files, keep] = useState<Files>(new Map());
  const [errors, validate] = useState<Record<string, string>>({}),
    [problem, fail] = useState(""),
    [processing, process] = useState(false),
    [saving, save] = useState(false);
  const latest = useRef(d),
    saved = useRef(d),
    alive = useRef(true),
    inFlight = useRef(false),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const current = data.drafts.find((x) => x.id === d.id),
    listing = data.listings.find((l) => l.id === d.listingId),
    maker = data.makers.find((m) => m.id === data.account?.makerId);
  const pending = data.pending.some(
    (i) => i.action.type === "publish" && i.action.id === d.id,
  );
  const conflict =
    !saving &&
    !!d.id &&
    (!current ||
      current.draftVersion !== d.draftVersion ||
      listing?.version !== d.baseListingVersion);
  useEffect(() => {
    if (pending) submitted.current = true;
  }, [pending, submitted]);
  const dirty = latest.current !== saved.current;
  useWarning(dirty || processing);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, []);
  async function persist(next: Draft, local: Files) {
    clearTimeout(timer.current);
    if (
      inFlight.current ||
      !alive.current ||
      pending ||
      uncertain ||
      (conflict && next.draftVersion !== current?.draftVersion)
    )
      return;
    inFlight.current = true;
    save(true);
    fail("");
    try {
      const result = await drafts.saveDraft(next, local);
      if (!alive.current) return;
      if (!next.id)
        window.history.replaceState(
          { fromMarket: history.state?.fromMarket },
          "",
          "/publish/?draft=" + result.id,
        );
      saved.current = result;
      if (latestFiles.current === local && local.size) {
        latestFiles.current = new Map();
        keep(latestFiles.current);
      }
      const later = latest.current;
      latest.current =
        later === next
          ? result
          : { ...later, id: result.id, draftVersion: result.draftVersion };
      set(latest.current);
      if (later !== next)
        timer.current = setTimeout(
          () => void persist(latest.current, latestFiles.current),
          200,
        );
    } catch (e) {
      if (latest.current === next && d.step !== next.step) latest.current = d;
      if (alive.current)
        fail(
          e instanceof Error && /[آ-ی]/.test(e.message)
            ? e.message
            : spaceError,
        );
    } finally {
      inFlight.current = false;
      if (alive.current) save(false);
    }
  }
  const latestFiles = useRef(files);
  function update(next: Draft, local = files) {
    clearTimeout(timer.current);
    const needed = new Set([...next.photos, next.makerPhoto]);
    const remaining = new Map([...local].filter(([id]) => needed.has(id)));
    latest.current = next;
    latestFiles.current = remaining;
    set(next);
    keep(remaining);
    validate({});
    if (conflict || pending || problem || uncertain) return;
    timer.current = setTimeout(
      () => void persist(latest.current, latestFiles.current),
      300,
    );
  }
  const f = d.fields,
    field = fields(f, (fields) => update({ ...d, fields }), errors);
  function choose(leaf: string) {
    const next = changeLeaf(d, leaf);
    if (
      Object.keys(f).some(
        (k) => f[k] && k !== "leaf" && next.fields[k] !== f[k],
      ) &&
      !confirm(
        "ویژگی‌ها و واحد ناسازگار حذف می‌شوند. عکس و اطلاعات عمومی می‌مانند. ادامه می‌دهید؟",
      )
    )
      return;
    update(next);
  }
  function step(n: Draft["step"]) {
    if (n > d.step) {
      const { errors } = review(d);
      if (f.city && !cityLocation(f.city))
        errors.city = "شهر عرضه را از فهرست انتخاب کنید";
      const issues =
        d.step === 1
          ? Object.fromEntries(
              Object.entries(errors).filter(([k]) =>
                ["leaf", "photos"].includes(k),
              ),
            )
          : errors;
      if (Object.keys(issues).length) {
        validate(issues);
        return;
      }
    }
    const target = { ...d, step: n };
    latest.current = target;
    validate({});
    void persist(target, files);
    window.scrollTo(0, 0);
  }
  const [submitting, submit] = useState(false);
  async function publish() {
    if (inFlight.current || submitting || conflict || pending) return;
    const { errors } = review(d, !maker);
    if (f.city && !cityLocation(f.city))
      errors.city = "شهر عرضه را از فهرست انتخاب کنید";
    if (Object.keys(errors).length) {
      validate(errors);
      return;
    }
    submit(true);
    if (dirty) await persist(d, files);
    if (alive.current && latest.current === saved.current) {
      const x = saved.current;
      submitted.current = true;
      const ok = await act({
        type: "publish",
        id: x.id,
        version: x.draftVersion,
        base: x.baseListingVersion ?? 0,
        first: !maker,
      });
      if (ok && x.listingId) router.replace("/listing/?id=" + x.listingId);
    }
    if (alive.current) submit(false);
  }
  const selectedCategory = f.leaf && category(f.leaf);

  const item: Listing = {
    ...review(d).values,
    id: d.id,
    makerId: maker?.id ?? "",
    publishedAt: listing?.publishedAt ?? "",
    status: listing?.status ?? "active",
    version: listing?.version ?? 1,
  };
  const locked = busy || pending || processing || submitting || uncertain;
  return (
    <section className="work listing-editor">
      <div className="editor-top">
        <Link className="editor-back" href="/mine/">
          <ArrowRight aria-hidden="true" size={18} /> آگهی‌های من
        </Link>
        <span
          className="editor-save-state"
          data-state={
            conflict || problem
              ? "error"
              : dirty || saving || processing
                ? "busy"
                : "saved"
          }
          role="status"
        >
          <span className="editor-status-dot" aria-hidden="true" />
          {processing
            ? "پردازش عکس…"
            : conflict
              ? "نسخه تغییر کرده"
              : problem
                ? "ذخیره نشد"
                : dirty || saving
                  ? "در حال ذخیره…"
                  : d.id
                    ? "پیش‌نویس ذخیره شد"
                    : "شروع پیش‌نویس"}
        </span>
      </div>
      <div className="editor-heading">
        <div className="editor-title-icon" aria-hidden="true">
          <Layers3 size={27} />
        </div>
        <div>
          {d.listingId && <span className="editor-kicker">مدیریت محصول</span>}
          <h1>{d.listingId ? "ویرایش آگهی" : "ثبت آگهی"}</h1>
        </div>
      </div>
      <div className="editor-step-card">
        <div className="editor-step-caption">
          <span>مراحل ثبت آگهی</span>
          <strong>گام {fa(d.step)} از ۳</strong>
        </div>
        <ol
          className="editor-progress"
          data-step={d.step}
          aria-label="مراحل ثبت آگهی"
        >
          {stages.map((s, i) => (
            <li
              key={s}
              data-state={
                i + 1 < d.step
                  ? "complete"
                  : i + 1 === d.step
                    ? "current"
                    : "pending"
              }
              aria-current={d.step === i + 1 ? "step" : undefined}
            >
              <button
                type="button"
                className="editor-step-link"
                aria-label={s}
                disabled={saving || locked || conflict || i + 1 > d.step + 1}
                onClick={() => { if (i + 1 !== d.step) step((i + 1) as Draft["step"]); }}
              >
              <span className="editor-step-number" aria-hidden="true">
                {i + 1 < d.step ? <Check size={19} /> : fa(i + 1)}
              </span>
              <span className="editor-step-name">{s}</span>
              <span className="editor-step-state">
                {i + 1 < d.step
                  ? "تکمیل شد"
                  : i + 1 === d.step
                    ? "در حال انجام"
                    : "مرحله بعد"}
              </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className="editor-stage-title">
        <h2>{stages[d.step - 1]}</h2>
        {stageHints[d.step - 1] && <p>{stageHints[d.step - 1]}</p>}
      </div>
      {conflict ? (
        <div className="issues" role="alert">
          نسخه تغییر کرده است. ذخیره متوقف شد. ورودی شما برای مرور باقی مانده
          است.
          {current ? (
            <>
              <details>
                <summary>مقایسه با نسخه ذخیره‌شده</summary>
                <p>
                  گام {fa(current.step)} · نسخه {fa(current.draftVersion)}
                </p>
                {Object.keys(fieldTitles)
                  .filter((k) => current.fields[k] !== f[k])
                  .map((k) => (
                    <p key={k}>
                      {fieldTitles[k]} · {comparison(k, current.fields[k])}{" "}
                      (ورودی شما · {comparison(k, f[k])})
                    </p>
                  ))}
                {current.photos.map((x, i) => (
                  <Photo key={i} photo={x} listingId={d.listingId} width="88" height="72" alt="" />
                ))}
                {listing && (
                  <p>
                    {listing.title} ·{" "}
                    {listing.status === "active" ? "فعال" : "ناموجود"}
                  </p>
                )}
              </details>
              <button
                onClick={() => {
                  if (
                    confirm("ورودی این صفحه با نسخه ذخیره‌شده جایگزین شود؟")
                  ) {
                    latest.current = saved.current = current;
                    set(current);
                    keep(new Map());
                    fail("");
                    validate({});
                  }
                }}
              >
                خواندن نسخه ذخیره‌شده
              </button>
              <button
                onClick={() => {
                  if (confirm("ورودی شما روی نسخه جدید ذخیره شود؟")) {
                    const next = {
                      ...d,
                      draftVersion: current.draftVersion,
                      baseListingVersion: listing?.version,
                      step: 1 as const,
                    };
                    latest.current = next;
                    set(next);
                    void persist(next, files);
                  }
                }}
              >
                اعمال دوباره پس از بررسی
              </button>
            </>
          ) : (
            "پیش‌نویس دیگر وجود ندارد."
          )}
        </div>
      ) : (
        problem && (
          <div className="editor-save-error" role="alert">
            <TriangleAlert aria-hidden="true" size={21} />
            <span>{problem}</span>
            <button disabled={locked} onClick={() => void persist(d, files)}>
              تلاش دوباره
            </button>
          </div>
        )
      )}
      <ErrorList errors={errors} />
      <fieldset
        disabled={
          locked || conflict || (saving && latest.current.step !== d.step)
        }
        className="stage"
      >
        {d.step === 1 ? (
          <>
            <div className="editor-group">
              <div className="editor-group-heading">
                <Layers3 aria-hidden="true" size={22} />
                <div>
                  <h3>دسته‌بندی محصول</h3>
                  <p>دستهٔ اصلی یا نام محصول را جست‌وجو کنید.</p>
                </div>
              </div>
              <SearchSelect floating
                label="دسته و زیردسته *"
                value={f.leaf ?? ""}
                options={leafOptions}
                optionDetails={leafDetails}
                emptyLabel="انتخاب کنید"
                triggerId="leaf"
                invalid={!!errors.leaf}
                describedBy={
                  errors.leaf
                    ? "leaf-error"
                    : selectedCategory
                      ? "leaf-path"
                      : undefined
                }
                searchLabel="جست‌وجوی دسته و زیردسته"
                onChange={choose}
              />
              {selectedCategory && f.leaf && (
                <small id="leaf-path">
                  {selectedCategory.title} / {selectedCategory.children[f.leaf]}
                </small>
              )}
              {errors.leaf && (
                <p id="leaf-error" className="editor-field-error" role="alert">
                  <TriangleAlert size={18} aria-hidden="true" />
                  {errors.leaf}
                </p>
              )}
            </div>
            <div className="editor-group editor-image-group">
              <div className="editor-group-heading">
                <ImagePlus aria-hidden="true" size={22} />
                <div>
                  <h3>تصاویر محصول</h3>
                  <p>عکس اول، تصویر اصلی آگهی در بازار خواهد بود.</p>
                </div>
              </div>
              <Images
                listingId={d.listingId}
                files={files}
                photos={d.photos}
                processing={process}
                onChange={(photos, map) =>
                  update({ ...latest.current, photos }, map)
                }
              />
              {errors.photos && (
                <p className="editor-field-error" role="alert">
                  <TriangleAlert size={18} aria-hidden="true" />
                  {errors.photos}
                </p>
              )}
            </div>
          </>
        ) : d.step === 2 ? (
          <Specs draft={d} update={update} errors={errors} />
        ) : (
          <>
            {!maker && (
              <>
                <div className="editor-group">
                  <div className="editor-group-heading">
                    <Sparkles size={22} aria-hidden="true" />
                    <div>
                      <h3>معرفی کسب‌وکار برای اولین انتشار</h3>
                      <p>نام و معرفی کوتاه شما کنار محصول نمایش داده می‌شود.</p>
                    </div>
                  </div>
                  {field("name", "نام کسب‌وکار *")}
                  {field("makerCity", "شهر پروفایل *")}
                  {field("bio", "معرفی کوتاه (اختیاری)", "long")}
                  <Images
                    label="تصویر کسب‌وکار"
                    processing={process}
                    files={files}
                    photos={d.makerPhoto ? [d.makerPhoto] : []}
                    onChange={([id], map) =>
                      update(
                        { ...latest.current, makerPhoto: id as string },
                        map,
                      )
                    }
                  />
                </div>
              </>
            )}
            <div className="editor-group editor-preview-group">
              <div className="editor-group-heading">
                <ScrollText size={22} aria-hidden="true" />
                <div>
                  <h3>پیش‌نمایش کارت و جزئیات</h3>
                  <p>همان اطلاعاتی که مشتری‌ها خواهند دید.</p>
                </div>
              </div>
              <div className="preview editor-preview-layout">
                <section className="editor-preview-card-pane" aria-label="نمای کارت آگهی">
                  <div className="editor-preview-pane-heading"><span>نمای کارت آگهی</span><small>فهرست محصولات</small></div>
                  <div className="products editor-preview-products">
                  <article className="market-product-card preview-product-card">
                    <div className="editor-preview-cover">
                      <Photo
                        photo={d.photos[0]} listingId={d.listingId}
                        local={
                          typeof d.photos[0] === "string"
                            ? files.get(d.photos[0])
                            : undefined
                        }
                        width="380"
                        height="285"
                        alt={item.title}
                      />
                      <h3>{item.title}</h3>
                    </div>
                    <div className="card-meta">
                      <div className="maker card-maker editor-preview-maker">
                        {(maker?.photo || d.makerPhoto) && (
                          <Photo
                            photo={maker?.photo || d.makerPhoto!}
                            local={
                              d.makerPhoto ? files.get(d.makerPhoto) : undefined
                            }
                            width="28"
                            height="28"
                            alt=""
                          />
                        )}
                        <span className="maker-name">
                          {maker?.name || f.name || "نام کسب‌وکار"}
                        </span>
                        <span className="maker-city">
                          <MapPin aria-hidden="true" />
                          {item.city}
                        </span>
                      </div>
                      <CardOffer item={item} />
                    </div>
                  </article>
                  </div>
                </section>
                <section className="editor-preview-details" aria-label="نمای جزئیات محصول">
                  <div className="editor-preview-pane-heading"><span>نمای جزئیات محصول</span><small>صفحه محصول</small></div>
                  <h3>{item.title}</h3>
                  <div className="editor-preview-tags">
                    <span>{category(f.leaf)?.title}</span>
                    <span>{category(f.leaf)?.children[f.leaf]}</span>
                    {item.gift && <span>مناسب هدیه</span>}
                  </div>
                  <div className="editor-preview-delivery">
                    {item.delivery.map((k) => deliveries[k]).join("، ")}
                  </div>
                  <div className="editor-preview-description">
                    <h4>معرفی و مشخصات</h4>
                    <Description item={item} />
                  </div>
                </section>
              </div>
              <div className="actions">
                {d.photos.map((x, i) => (
                  <Photo
                    key={i}
                    photo={x} listingId={d.listingId}
                    local={typeof x === "string" ? files.get(x) : undefined}
                    width="88"
                    height="72"
                    alt={"عکس " + fa(i + 1)}
                  />
                ))}
              </div>
              <button disabled={saving} onClick={() => step(1)}>
                اصلاح دسته و عکس
              </button>
            </div>
          </>
        )}
        <div className="steps editor-steps">
          <div className="editor-step-footer">
            <strong>گام {fa(d.step)} از ۳</strong>
            <span className="editor-footer-progress" aria-hidden="true">
              {[1,2,3].map(n => <i key={n} data-filled={n <= d.step} />)}
            </span>
          </div>
          <div className="editor-step-actions">
            {d.step > 1 ? (
              <button
                type="button"
                className="editor-back"
                disabled={saving}
                onClick={() => step(d.step === 3 ? 2 : 1)}
              >
                <ArrowRight size={19} aria-hidden="true" /> قبلی
              </button>
            ) : (
              <Link href="/mine/" className="editor-back"><ArrowRight size={19} aria-hidden="true" /> بازگشت</Link>
            )}
            {d.step < 3 ? (
              <PrimaryButton
                pending={saving || processing}
                disabled={saving || !!problem}
                onClick={() => step(d.step === 1 ? 2 : 3)}
              >
                ادامه <ArrowLeft size={19} aria-hidden="true" />
              </PrimaryButton>
            ) : (
              <PrimaryButton pending={saving || submitting || processing} disabled={saving || !!problem} onClick={publish}>
                {d.listingId ? "اعمال ویرایش" : "انتشار آگهی"}
              </PrimaryButton>
            )}
          </div>
        </div>
      </fieldset>
      <ActivityFeedback active={(processing || saving) && !submitting} label={processing ? "در حال آماده‌سازی عکس…" : "در حال ذخیره پیش‌نویس…"}/>
    </section>
  );
}
