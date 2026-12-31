"use client";
import {
  ImagePlus,
  GripVertical,
  ArrowLeft,
  ArrowRight,
  Trash2,
  Star,
  TriangleAlert,
  ChevronLeft,
  ChevronDown,
  MapPin,
} from "lucide-react";
import { CityPicker } from "@/components/city-picker";
import { cityLabel, cityLocation, cityValues } from "@/domain/locations";
import { useEffect, useRef, useState } from "react";
import { prepare } from "@/domain/photos";
import { fa, persianDigits } from "@/domain/format";
import { MoneyInput } from "@/components/money-input";
import { SearchSelect } from "@/components/search-select";
import { RouteEmpty } from "@/components/controls";
import { Photo } from "@/components/photo";
import { useMarket } from "@/app/providers";
import Link from "@/components/navigation-feedback";
export function SignIn({ intent }: { intent: string }) {
  return (
    <RouteEmpty title="ابتدا حساب خود را انتخاب کنید"
      description="برای ادامه وارد حساب کاربری خود شوید یا یک حساب تازه بسازید."
      action="انتخاب حساب" href={"/login/?intent="+intent}
      secondary={{label:"خانه",href:"/"}} icon="account" />
  );
}
export function useWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    const leave = (e: Event) => {
      if (
        e.type === "click" &&
        !(e.target as Element).closest("a[href]:not([href^='#'])")
      )
        return;
      if (!confirm("تغییرات ذخیره نشده‌اند. از این صفحه خارج می‌شوید؟")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    const nav = (window as Window & { navigation?: EventTarget }).navigation;
    const back = (e: Event) => {
      if (
        "navigationType" in e &&
        e.navigationType === "traverse" &&
        e.cancelable
      )
        leave(e);
    };
    nav?.addEventListener("navigate", back);
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", leave, true);
    document.addEventListener("submit", leave, true);
    return () => {
      nav?.removeEventListener("navigate", back);
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", leave, true);
      document.removeEventListener("submit", leave, true);
    };
  }, [dirty]);
}
export function ListingCityField({
  id,
  label,
  value,
  onChange,
  error,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const [open, setOpen] = useState(false);
  const valid = cityLocation(value)?.value;
  return (
    <div className="listing-city-field">
      <span id={id + "-label"}>{label}</span>
      <button
        id={id}
        type="button"
        className="listing-city-trigger"
        data-value={value}
        aria-label={"انتخاب " + label + (valid ? ": " + cityLabel(valid) : "")}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-invalid={!!error}
        aria-describedby={error ? id + "-error" : undefined}
        onClick={() => setOpen(true)}
      >
        <MapPin aria-hidden="true" size={18} />
        <span>{valid ? cityLabel(valid) : "انتخاب شهر"}</span>
        <ChevronDown aria-hidden="true" size={18} />
      </button>
      {!valid && value && (
        <small>شهر قبلی: {value} · یک شهر معتبر انتخاب کنید.</small>
      )}
      {error && (
        <small className="editor-field-error" role="alert" id={id + "-error"}>
          <TriangleAlert size={17} aria-hidden="true" />
          {error}
        </small>
      )}
      {open && (
        <CityPicker
          single
          cities={cityValues}
          value={valid ? [valid] : []}
          close={() => setOpen(false)}
          apply={(selection) => {
            if (selection[0]) onChange(selection[0]);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}
export type Files = Map<string, Blob>;
type ImagesProps = {
  listingId?: string;
  photos: (number | string)[];
  files: Files;
  label?: string;
  onChange: (photos: (number | string)[], files: Files) => void;
  processing: (v: boolean) => void;
};
export function Images({
  photos,
  files,
  listingId,
  label,
  onChange,
  processing,
}: ImagesProps) {
  const [accepted, setAccepted] = useState<string[]>([]);
  const [messages, set] = useState<string[]>([]),
    alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const limit = label ? 1 : 6;
  const fileInput = useRef<HTMLInputElement>(null);
  const dragIndex = useRef<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);
  async function upload(batch: File[]) {
    processing(true);
    const names: string[] = [];
    const errors: string[] = [],
      next = [...photos],
      added = new Map(files);
    try {
      for (const file of batch) {
        if (!alive.current) return;
        if (!label && next.length >= limit) {
          errors.push(file.name + " · حداکثر ۶ عکس");
          continue;
        }
        try {
          const { blob, id } = await prepare(file);
          if (!alive.current) return;
          if (label) next.length = 0;
          next.push(id);
          added.set(id, blob);
          names.push(file.name);
        } catch (e) {
          errors.push(
            file.name +
              " · " +
              (e instanceof Error && /[آ-ی]/.test(e.message)
                ? e.message
                : "تبدیل عکس ممکن نشد"),
          );
        }
      }
      try {
        const { quota, usage } = await navigator.storage.estimate();
        if (
          quota &&
          usage !== undefined &&
          quota - usage < [...added.values()].reduce((n, b) => n + b.size, 0)
        )
          errors.push("فضای مرورگر ممکن است کافی نباشد");
      } catch {}
      if (!alive.current) return;
      if (
        added.size > files.size ||
        next.length !== photos.length ||
        next.some((x, i) => x !== photos[i])
      )
        onChange(next, added);
      setAccepted(names);
      set(errors);
    } finally {
      if (alive.current) processing(false);
    }
  }
  function move(i: number, to: number) {
    if (i < 0 || i >= photos.length || i === to) return;
    const next = [...photos],
      item = next.splice(i, 1)[0];
    if (to >= 0) next.splice(to, 0, item);
    if (to < 0) setAccepted([]);
    onChange(next, files);
  }
  return (
    <div className={"images" + (label ? "" : " product-photo-gallery")}>
      {label ? <strong>{label}</strong> : <div className="photo-selection-count"><span>تصاویر انتخاب‌شده</span><div aria-hidden="true" className="photo-count-segments">{Array.from({length:6},(_,i)=><i key={i} data-filled={i<photos.length}/>)}</div><strong role="status">{fa(photos.length)} از ۶</strong></div>}
      <p>
        {label ? "یک عکس اختیاری" : "۱ تا ۶ عکس"} JPEG، PNG یا WebP. هر عکس
        حداکثر ۵ MiB و ۱۶ میلیون پیکسل.
      </p>
      <label className="file-choice btn">
        <ImagePlus aria-hidden="true" />
        {label ? "انتخاب عکس" : "افزودن عکس"}
        <input
          ref={fileInput}
          id={label ? undefined : "photos"}
          aria-label={label ?? "افزودن عکس"}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          multiple={!label}
          onChange={(e) => {
            const batch = Array.from(e.target.files ?? []);
            e.target.value = "";
            if (batch.length) void upload(batch);
          }}
        />
      </label>
      {accepted.length > 0 && (
        <small className="upload-result" role="status">
          عکس‌های افزوده‌شده در آخرین انتخاب
          {accepted.map((name, i) => (
            <bdi key={i}>{name}</bdi>
          ))}
        </small>
      )}
      {messages.map((m, i) => (
        <p className="editor-upload-error" role="alert" key={i}>
          <TriangleAlert size={18} aria-hidden="true" />
          {m}
        </p>
      ))}
      {label ? (
      <div className="photoGrid">
        {photos.map((x, i) => (
          <div key={i}>
            <Photo
              photo={x} listingId={listingId}
              local={typeof x === "string" ? files.get(x) : undefined}
              width="152"
              height="120"
              alt={label ?? "عکس " + fa(i + 1)}
            />
            {!label &&
              (i === 0 ? (
                <b>کاور</b>
              ) : (
                <button
                  aria-label={"کاور کردن عکس " + fa(i + 1)}
                  onClick={() => move(i, 0)}
                >
                  انتخاب کاور
                </button>
              ))}
            <div className="actions">
              {i > 0 && (
                <button
                  aria-label={"انتقال عکس " + fa(i + 1) + " به قبل"}
                  onClick={() => move(i, i - 1)}
                >
                  قبل
                </button>
              )}
              {i < photos.length - 1 && (
                <button
                  aria-label={"انتقال عکس " + fa(i + 1) + " به بعد"}
                  onClick={() => move(i, i + 1)}
                >
                  بعد
                </button>
              )}
              <button
                aria-label={"حذف " + (label ?? "عکس " + fa(i + 1))}
                onClick={() => move(i, -1)}
              >
                حذف
              </button>
            </div>
          </div>
        ))}
      </div>
      ) : (
        <div className="photoGrid photo-slots" aria-label="شش جایگاه عکس محصول">
          {Array.from({ length: limit }, (_, i) => {
            const x = photos[i];
            if (x === undefined) return (
              <button
                type="button"
                className="photo-slot photo-slot-empty"
                key={"empty-" + i}
                aria-label={"افزودن عکس در جایگاه " + fa(i + 1)}
                onClick={() => fileInput.current?.click()}
              >
                <span className="photo-slot-index">{fa(i + 1)}</span>
                <span className="photo-slot-add"><ImagePlus size={28} aria-hidden="true" /></span>
                <strong>{i === 0 ? "عکس اصلی" : "افزودن عکس"}</strong>
              </button>
            );
            return (
              <div
                key={String(x) + "-" + i}
                data-photo-key={String(x)}
                className="photo-slot photo-slot-filled"
                data-drag-over={dragOver === i}
                draggable
                onDragStart={(e) => {
                  dragIndex.current = i;
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", String(i));
                }}
                onDragOver={(e) => {
                  if (dragIndex.current === null) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  setDragOver(i);
                }}
                onDragLeave={() => setDragOver(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  const from = dragIndex.current;
                  dragIndex.current = null;
                  setDragOver(null);
                  if (from !== null && !e.currentTarget.closest("fieldset:disabled")) move(from, i);
                }}
                onDragEnd={() => { dragIndex.current = null; setDragOver(null); }}
              >
                <div className="photo-slot-preview">
                  <Photo photo={x} listingId={listingId} local={typeof x === "string" ? files.get(x) : undefined}
                    width="152" height="120" alt={"عکس " + fa(i + 1)} />
                  <span className="photo-slot-index">{fa(i + 1)}</span>

                  <span className="photo-grip" aria-hidden="true"><GripVertical size={19}/></span>
                </div>
                {i !== 0 ? (
                  <button type="button" className="photo-cover-action" aria-label={"کاور کردن عکس " + fa(i + 1)} onClick={() => move(i, 0)}>
                    <Star size={16} aria-hidden="true"/> انتخاب عکس اصلی
                  </button>
                ) : <b className="photo-cover-action">عکس اصلی آگهی</b>}
                <div className="actions photo-slot-actions">
                  {i > 0 && <button type="button" aria-label={"انتقال عکس " + fa(i + 1) + " به قبل"} title="انتقال به قبل" onClick={() => move(i,i-1)}><ArrowRight size={18} aria-hidden="true"/></button>}
                  {i < photos.length - 1 && <button type="button" aria-label={"انتقال عکس " + fa(i + 1) + " به بعد"} title="انتقال به بعد" onClick={() => move(i,i+1)}><ArrowLeft size={18} aria-hidden="true"/></button>}
                  <button type="button" className="photo-remove" aria-label={"حذف عکس " + fa(i+1)} title="حذف عکس" onClick={() => move(i,-1)}><Trash2 size={18} aria-hidden="true"/></button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
export function ErrorList({ errors }: { errors: Record<string, string> }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (Object.keys(errors).length) ref.current?.focus();
  }, [errors]);
  return Object.keys(errors).length ? (
    <div
      className="issues editor-error-summary"
      role="alert"
      ref={ref}
      tabIndex={-1}
    >
      <strong className="editor-error-heading">
        <TriangleAlert size={20} aria-hidden="true" />
        <span>موارد زیر را بررسی کنید</span>
        <span className="editor-error-count">{fa(Object.keys(errors).length)} مورد</span>
      </strong>
      <ul>
        {Object.entries(errors).map(([id, msg]) => (
          <li key={id}>
            <a
              href={"#" + id}
              onClick={(event) => {
                const target = document.getElementById(id);
                if (target) {
                  event.preventDefault();
                  target.focus();
                  target.scrollIntoView({ block: "center", behavior: "auto" });
                }
              }}
            >
              {msg}
              <ChevronLeft size={16} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  ) : null;
}
export function fields(
  values: Record<string, string>,
  update: (v: Record<string, string>) => void,
  errors: Record<string, string>,
) {
  return (
    id: string,
    label: string,
    options?: Record<string, string> | "long" | "check",
    hint?: string,
  ) => {
    const props = {
      id,
      "aria-invalid": !!errors[id],
      "aria-describedby": errors[id] ? id + "-error" : undefined,
    };
    const change = (v: string) => update({ ...values, [id]: v });
    const value = values[id] ?? "";
    const numberField = ["amount", "prep", "weight", "volume", "servings", "count", "shelf", "age", "length", "width", "height", "readyDate"].includes(id);
    if (typeof options === "object") {
      return <div key={id} className="field">
        <SearchSelect floating label={label} value={value}
          options={Object.fromEntries(Object.entries(options).map(([k,v])=>[k,persianDigits(v)]))}
          emptyLabel={options[""] || "انتخاب کنید"} allowEmpty={Object.hasOwn(options,"") || !value}
          triggerId={id} invalid={!!errors[id]} describedBy={errors[id] ? id+"-error" : undefined}
          onChange={change}
        />
        {hint && <small>{hint}</small>}
        {errors[id] && <small role="alert" id={id+"-error"}><TriangleAlert size={16} aria-hidden="true"/>{errors[id]}</small>}
      </div>;
    }
    return (
      <label key={id} className={options === "check" ? "tick market-toggle" : "field"}>
        {options === "check" ? <span className="market-toggle-label">{label}</span> : <span className="editor-field-label">{label}</span>}
        {options === "check" ? (
          <>
          <input
            {...props}
            type="checkbox"
            checked={value === "yes"}
            onChange={(e) => change(e.target.checked ? "yes" : "")}
          />
          <span className="market-toggle-track" aria-hidden="true"/>
          </>
        ) : options === "long" ? (
          <textarea
            {...props}
            rows={4}
            value={value}
            onChange={(e) => change(e.target.value)}
          />
        ) : id === "amount" ? (
          <MoneyInput {...props} value={value} onValueChange={change} strict />
        ) : (
          <input
            {...props}
            type="text"
            inputMode={numberField && !["age","readyDate"].includes(id) ? (["weight","volume","length","width","height"].includes(id) ? "decimal" : "numeric") : undefined}
            value={numberField ? persianDigits(value) : value}
            onChange={(e) =>
              change(
                numberField
                  ? persianDigits(["amount", "prep"].includes(id) ? e.target.value.replace(/[^0-9۰-۹٠-٩,٬]/g, "") : e.target.value)
                  : e.target.value,
              )
            }
          />
        )}
        {hint && <small>{hint}</small>}
        {errors[id] && (
          <small role="alert" id={id + "-error"}>
            <TriangleAlert size={16} aria-hidden="true" />
            {errors[id]}
          </small>
        )}
      </label>
    );
  };
}
export function Result({
  operationId,
  result,
}: {
  operationId: string;
  result: string;
}) {
  const { drafts, data } = useMarket();
  return (
    <section className="panel">
      <h1>آگهی ثبت شد</h1>
      {data.listings.some((l) => l.id === result) ? (
        <Link
          className="btn primary"
          href={"/listing/?id=" + result}
          onClick={() => void drafts.observe(operationId).catch(() => {})}
        >
          مشاهده آگهی
        </Link>
      ) : (
        <p>آگهی حذف شده است</p>
      )}
      <Link
        href="/mine/"
        onClick={() => void drafts.observe(operationId).catch(() => {})}
      >
        آگهی‌های من
      </Link>
    </section>
  );
}
