"use client";
import {
  ImagePlus,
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
import { Photo } from "@/components/photo";
import { useMarket } from "@/app/providers";
import Link from "next/link";
export function SignIn({ intent }: { intent: string }) {
  return (
    <section className="panel">
      <h1>ابتدا حساب خود را انتخاب کنید</h1>
      <Link className="btn primary" href={"/login/?intent=" + intent}>
        انتخاب حساب
      </Link>
      <Link href="/">خانه</Link>
    </section>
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
  photos: (number | string)[];
  files: Files;
  label?: string;
  onChange: (photos: (number | string)[], files: Files) => void;
  processing: (v: boolean) => void;
};
export function Images({
  photos,
  files,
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
    const next = [...photos],
      item = next.splice(i, 1)[0];
    if (to >= 0) next.splice(to, 0, item);
    if (to < 0) setAccepted([]);
    onChange(next, files);
  }
  return (
    <div className="images">
      <strong>{label ?? "عکس محصول · " + fa(photos.length) + " از ۶"}</strong>
      <p>
        {label ? "یک عکس اختیاری" : "۱ تا ۶ عکس"} JPEG، PNG یا WebP. هر عکس
        حداکثر ۵ MiB و ۱۶ میلیون پیکسل.
      </p>
      <label className="file-choice btn">
        <ImagePlus aria-hidden="true" />
        {label ? "انتخاب عکس" : "افزودن عکس"}
        <input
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
        <p role="alert" key={i}>
          {m}
        </p>
      ))}
      <div className="photoGrid">
        {photos.map((x, i) => (
          <div key={i}>
            <Photo
              photo={x}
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
        <TriangleAlert size={20} aria-hidden="true" /> موارد زیر را بررسی کنید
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
    return (
      <label key={id} className={options === "check" ? "tick" : "field"}>
        {label}
        {options === "check" ? (
          <input
            {...props}
            type="checkbox"
            checked={value === "yes"}
            onChange={(e) => change(e.target.checked ? "yes" : "")}
          />
        ) : options === "long" ? (
          <textarea
            {...props}
            rows={4}
            value={value}
            onChange={(e) => change(e.target.value)}
          />
        ) : typeof options === "object" ? (
          <select
            {...props}
            value={value}
            onChange={(e) => change(e.target.value)}
          >
            {!Object.hasOwn(options, "") && !value && (
              <option value="">انتخاب کنید</option>
            )}
            {Object.entries(options).map(([k, v]) => (
              <option key={k} value={k}>
                {persianDigits(v)}
              </option>
            ))}
          </select>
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
