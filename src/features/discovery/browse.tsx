"use client";
import {
  useId,
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  type ReactNode,
} from "react";
import Link from "@/components/navigation-feedback";
import { useSearchParams } from "next/navigation";
import { categories } from "@/domain/categories";
import { choices, criteria, search, sorts, titles } from "@/domain/catalog";
import { fa, persianDigits } from "@/domain/format";
import { MoneyInput } from "@/components/money-input";
import { Products } from "@/components/product-card";
import { useMarket } from "@/app/providers";
import { Dialog } from "@/components/dialog";
import { CityPicker } from "@/components/city-picker";
import { citySelectionLabel, writeCities } from "@/domain/locations";
import { EmptyState, FilterChip, PrimaryButton } from "@/components/controls";
import { SearchSelect } from "@/components/search-select";
import { useListingViews } from "./listing-views";
import {
  SlidersHorizontal,
  Check,
  MapPin,
  ChevronDown,
  ChevronLeft,
  Wallet,
  Sparkles,
  Package,
  Truck,
  ListFilter,
} from "lucide-react";
import "./catalog-sort.css";
const flags = ["gift", "personal", "send"];
const priceFilterLabels = {
  fixed: "ثابت",
  from: "شروع از مبلغ مشخص",
  negotiable: "توافقی",
};
const filterTitles: Record<string, string> = {
  ...titles,
  min: "حداقل مبلغ",
  max: "حداکثر مبلغ",
};
function CatalogSort({
  value,
  choose,
}: {
  value: keyof typeof sorts;
  choose: (value: string) => void;
}) {
  const menuId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const entries = Object.entries(sorts);
  const selected = Math.max(
    0,
    entries.findIndex(([key]) => key === value),
  );
  const options = () =>
    Array.from(
      root.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ??
        [],
    );
  function close(restore = false) {
    setOpen(false);
    if (restore) trigger.current?.focus({ preventScroll: true });
  }
  useLayoutEffect(() => {
    if (open) options()[selected]?.focus({ preventScroll: true });
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  const description =
    value === "popular"
      ? "آمار همین مرورگر؛ تعداد باز کردن آگهی"
      : value === "ordered"
        ? "شمار درخواست‌های تأییدشده در همین مرورگر، نه فروش واقعی"
        : undefined;
  return (
    <div
      ref={root}
      className="catalog-sort"
      onBlur={(event) => {
        if (open && !event.currentTarget.contains(event.relatedTarget as Node))
          close();
      }}
    >
      <button
        ref={trigger}
        id="catalog-sort"
        type="button"
        className="catalog-sort-trigger"
        aria-label={"ترتیب: " + sorts[value]}
        aria-description={description}
        data-value={value}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => (open ? close(true) : setOpen(true))}
        onKeyDown={(event) => {
          if ((event.key === "ArrowDown" || event.key === "ArrowUp") && !open) {
            event.preventDefault();
            setOpen(true);
          }
          if (event.key === "Escape" && open) {
            event.preventDefault();
            close(true);
          }
        }}
      >
        <span className="catalog-sort-label">ترتیب:</span>
        <span className="catalog-sort-value">{value === "ordered" ? "سفارش تأییدشده" : sorts[value]}</span>
        <ChevronDown aria-hidden="true" size={17} />
      </button>
      {open && (
        <div
          id={menuId}
          className="catalog-sort-panel"
          role="listbox"
          aria-label="ترتیب محصولات"
          onKeyDown={(event) => {
            const controls = options();
            const i = controls.indexOf(
              document.activeElement as HTMLButtonElement,
            );
            if (event.key === "Escape") {
              event.preventDefault();
              close(true);
            } else if (
              ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)
            ) {
              event.preventDefault();
              const next =
                event.key === "Home"
                  ? 0
                  : event.key === "End"
                    ? controls.length - 1
                    : Math.max(
                        0,
                        Math.min(
                          controls.length - 1,
                          i + (event.key === "ArrowDown" ? 1 : -1),
                        ),
                      );
              controls[next]?.focus({ preventScroll: true });
              controls[next]?.scrollIntoView({ block: "nearest" });
            }
          }}
        >
          {entries.map(([key, title]) => (
            <button
              key={key}
              type="button"
              role="option"
              data-value={key}
              aria-selected={key === value}
              tabIndex={-1}
              onClick={() => {
                choose(key);
                close(true);
              }}
            >
              <span>{title}</span>
              {key === value && <Check size={16} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
function FilterGroup({
  name,
  title,
  active,
  children,
}: {
  name: string;
  title: string;
  active: number;
  children: ReactNode;
}) {
  const [expanded, setExpanded] = useState(active > 0);
  const Icon =
    name === "price"
      ? Wallet
      : name === "features"
        ? Sparkles
        : name === "supply"
          ? Package
          : name === "delivery"
            ? Truck
            : ListFilter;
  return (
    <details
      className="filter-group"
      data-filter-group={name}
      open={expanded}
      onToggle={(e) => setExpanded(e.currentTarget.open)}
    >
      <summary>
        <Icon className="filter-group-icon" aria-hidden="true" />
        <span>{title}</span>
        {active > 0 && (
          <b aria-label={fa(active) + " فیلتر انتخاب‌شده"}>{fa(active)}</b>
        )}
        <ChevronDown className="filter-group-arrow" aria-hidden="true" />
      </summary>
      <div className="filter-group-body">{children}</div>
    </details>
  );
}

function Filters({
  params,
  apply,
}: {
  params: URLSearchParams;
  apply: (p: URLSearchParams) => void;
}) {
  const { data } = useMarket();
  const [p, set] = useState(params),
    [errors, err] = useState<Record<string, string>>({});
  const summary = useRef<HTMLDivElement>(null);
  const prefix = useId() + "-filter-";
  const [cityOpen, setCityOpen] = useState(false);
  const groups = choices(data, p);
  const count = (...keys: string[]) =>
    keys.reduce((n, k) => n + p.getAll(k).filter(Boolean).length, 0);
  const c = categories.find((c) => c.id === p.get("category"));
  function update(k: string, v: string, toggle = false) {
    let next = new URLSearchParams(p);
    if (toggle) next.has(k, v) ? next.delete(k, v) : next.append(k, v);
    else if (v) next.set(k, v);
    else next.delete(k);
    if (k === "category" || k === "leaf") {
      if (k === "category") next.delete("leaf");
      const keep = choices(data, next);
      for (const field of Object.keys(groups))
        for (const value of next.getAll(field))
          if (!keep[field] || !Object.hasOwn(keep[field], value))
            next.delete(field, value);
      if (next.get("category") !== "toy") next.delete("age");
    }
    set(next);
  }
  const field = (k: string, list: Record<string, string>) => (
    <SearchSelect
      label={titles[k]}
      value={p.get(k) || ""}
      options={list}
      onChange={(value) => update(k, value)}
    />
  );
  return (
    <>
      <form
        className="filters"
        onSubmit={(e) => {
          e.preventDefault();
          const result = criteria(data, p);
          err(result.errors);
          if (Object.keys(result.errors).length) {
            for (const k of Object.keys(result.errors)) {
              const group = document
                .getElementById(prefix + k)
                ?.closest("details");
              if (group) group.open = true;
            }
            requestAnimationFrame(() => summary.current?.focus());
          } else apply(result.params);
        }}
      >
        <div className="filter-fields">
          {Object.keys(errors).length > 0 && (
            <div role="alert" ref={summary} tabIndex={-1}>
              {Object.entries(errors).map(([k, v]) => (
                <a
                  key={k}
                  href={"#" + prefix + k}
                  onClick={(event) => {
                    event.preventDefault();
                    const target = document.getElementById(prefix + k);
                    const group = target?.closest("details");
                    if (group) group.open = true;
                    requestAnimationFrame(() => target?.focus());
                  }}
                >
                  {filterTitles[k]} · {v}
                </a>
              ))}
            </div>
          )}
          {field(
            "category",
            Object.fromEntries(categories.map((x) => [x.id, x.title])),
          )}
          {c && field("leaf", c.children)}
          <div className="filter-city-field">
            <span>شهر عرضه</span>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={cityOpen}
              onClick={() => setCityOpen(true)}
            >
              <MapPin />
              {citySelectionLabel(p.getAll("city"))}
              <ChevronDown />
            </button>
          </div>

          <p className="filter-section-label">فیلترهای بیشتر</p>
          <div className="filter-secondary-list">
            <FilterGroup
              name="price"
              title="قیمت (تومان)"
              active={count("min", "max", "price")}
            >
              {["min", "max"].map((k) => (
                <label key={k}>
                  {filterTitles[k]}
                  <MoneyInput
                    id={prefix + k}
                    value={p.get(k) || ""}
                    onValueChange={(value) => update(k, value)}
                    aria-invalid={!!errors[k]}
                    aria-describedby={
                      errors[k] ? prefix + k + "-error" : undefined
                    }
                  />
                  {errors[k] && (
                    <span id={prefix + k + "-error"} role="alert">
                      {errors[k]}
                    </span>
                  )}
                </label>
              ))}
              <div className="filter-price-method">
                <strong>شیوه تعیین مبلغ</strong>
                {Object.entries(priceFilterLabels).map(([v, label]) => (
                  <label key={v} className="market-toggle">
                    <input
                      type="checkbox"
                      checked={p.has("price", v)}
                      onChange={() => update("price", v, true)}
                    />
                    <span className="market-toggle-track filter-switch-track" aria-hidden="true" />
                    <span className="market-toggle-label filter-switch-label">{label}</span>
                  </label>
                ))}
              </div>
            </FilterGroup>
            {c?.id === "toy" && (
              <FilterGroup name="age" title="سن مناسب" active={count("age")}>
                <label>
                  سن (ماه)
                  <input
                    id={prefix + "age"}
                    aria-invalid={!!errors.age}
                    aria-describedby={
                      errors.age ? prefix + "age-error" : undefined
                    }
                    inputMode="numeric"
                    value={persianDigits(p.get("age") || "")}
                    onChange={(e) =>
                      update("age", persianDigits(e.target.value))
                    }
                  />
                  {errors.age && (
                    <span id={prefix + "age-error"} role="alert">
                      {errors.age}
                    </span>
                  )}
                </label>
              </FilterGroup>
            )}
            <FilterGroup
              name="features"
              title="ویژگی‌های محصول"
              active={count(...flags)}
            >
              {flags.map((k) => (
                <label key={k} className="market-toggle">
                  <input
                    type="checkbox"
                    checked={p.has(k)}
                    onChange={() => update(k, "1", true)}
                  />
                  <span className="market-toggle-track" aria-hidden="true"/>
                  <span className="market-toggle-label">{titles[k]}</span>
                </label>
              ))}
            </FilterGroup>
            {Object.entries(groups)
              .filter(
                ([k, v]) =>
                  !["city", "price"].includes(k) && Object.keys(v).length,
              )
              .map(([k, opts]) => (
                <FilterGroup
                  key={k}
                  name={k}
                  title={titles[k]}
                  active={count(k)}
                >
                  {Object.entries(opts).map(([v, label]) => (
                    <label key={v} className="market-toggle">
                      <input
                        type="checkbox"
                        checked={p.has(k, v)}
                        onChange={() => update(k, v, true)}
                      />
                      <span className="market-toggle-track" aria-hidden="true"/>
                      <span className="market-toggle-label">{label}</span>
                    </label>
                  ))}
                  {k === "allergens" && (
                    <small>
                      اطلاعات به اعلام سازنده است و تضمین سلامت نیست.
                    </small>
                  )}
                </FilterGroup>
              ))}
          </div>
        </div>
        <PrimaryButton>نمایش نتایج</PrimaryButton>
      </form>
      {cityOpen && (
        <CityPicker
          cities={Object.keys(groups.city)}
          value={p.getAll("city")}
          close={() => setCityOpen(false)}
          apply={(cities) => {
            const next = new URLSearchParams(p);
            writeCities(next, cities);
            set(next);
            setCityOpen(false);
          }}
        />
      )}
    </>
  );
}
export default function Browse() {
  const { data, temporary } = useMarket(),
    query = useSearchParams();
  const raw = new URLSearchParams(query.toString()),
    panel = raw.get("panel");
  raw.delete("panel");
  const views = useListingViews(temporary);
  const { params, errors } = criteria(data, raw),
    items = search(data, params, {
      views,
      confirmedOrders: data.confirmedOrders,
    }),
    c = categories.find((c) => c.id === params.get("category"));
  const [folded, fold] = useState(false),
    [open, toggle] = useState(!!panel && panel !== "city");
  const dict: Record<string, Record<string, string>> = {
    ...choices(data, params),
    price: priceFilterLabels,
    category: Object.fromEntries(categories.map((x) => [x.id, x.title])),
    leaf: c?.children ?? {},
  };
  function apply(p: URLSearchParams) {
    toggle(false);
    const url = "/browse/" + (p.size ? "?" + p : "");
    // The query-only update must commit the history entry synchronously,
    // before a customer can open a resulting product and press Back.
    if (location.pathname + location.search !== url)
      window.history.pushState(null, "", url);
  }
  function clear(k?: string, v?: string) {
    const p = new URLSearchParams(params);
    if (k) p.delete(k, v);
    else
      for (const name of [...p.keys()])
        if (!["q", "sort"].includes(name)) p.delete(name);
    if (k === "category") p.delete("leaf");
    apply(criteria(data, p).params);
  }
  const filters = (
    <Filters key={query.toString()} params={params} apply={apply} />
  );
  return (
    <>
      <div className="catalog-head catalog-toolbar">
        <div className="catalog-title-block">
          <h1>
            {c?.title || "همه محصولات"}{" "}
            {c && c.children[params.get("leaf") || ""]}
          </h1>
          <strong role="status" className="catalog-result-count">
            {fa(items.length)} محصول پیدا شد
          </strong>
        </div>
        <div className="catalog-tools">
          <div className="actions filter-bar">
            <button
              className="wide section-link"
              aria-expanded={!folded}
              onClick={() => fold(!folded)}
            >
              {folded ? "نمایش فیلترها" : "بستن فیلترها"}{" "}
              <SlidersHorizontal aria-hidden="true" />
            </button>
            <button
              className="narrow section-link"
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => toggle(true)}
            >
              فیلترها <SlidersHorizontal aria-hidden="true" />
            </button>
            <Link
              className="section-link catalog-categories-link"
              href="/categories/"
            >
              همه دسته‌ها <ChevronLeft aria-hidden="true" />
            </Link>
          </div>
          <CatalogSort
            value={(params.get("sort") || "new") as keyof typeof sorts}
            choose={(value) => {
              const next = new URLSearchParams(params);
              next.set("sort", value);
              apply(next);
            }}
          />
        </div>
      </div>
      {c && (
        <nav className="catalog-category-nav" aria-label="زیردسته‌ها">
          {c &&
            Object.entries(c.children).map(([leaf, label]) => {
              const next = new URLSearchParams(params);
              next.set("leaf", leaf);
              return (
                <Link
                  key={leaf}
                  href={"/browse/?" + criteria(data, next).params}
                  aria-current={
                    params.get("leaf") === leaf ? "page" : undefined
                  }
                >
                  {label}
                </Link>
              );
            })}
        </nav>
      )}
      {[...params.keys()].some((k) => k !== "sort") && (
        <div className="actions catalog-active-filters">
          {[...params]
            .filter(([k]) => k !== "sort")
            .map(([k, v]) => (
              <FilterChip
                key={k + v}
                remove={() => clear(k, v)}
                label={
                  flags.includes(k)
                    ? titles[k]
                    : filterTitles[k] +
                      " " +
                      (dict[k]?.[v] ??
                        (["min", "max", "age"].includes(k) ? fa(Number(v)) : v))
                }
              />
            ))}
          {[...params.keys()].some((k) => k !== "sort" && k !== "q") && (
            <button className="link filter-reset-link" onClick={() => clear()}>
              پاک‌کردن فیلترها
            </button>
          )}
        </div>
      )}
      {Object.entries(errors).map(([k, v]) => (
        <p role="alert" key={k}>
          {titles[k] || "نشانی"} · {v}
        </p>
      ))}
      <div className="browse">
        {!folded && <div className="wide sidebar">{filters}</div>}
        <div>
          {items.length ? (
            <Products items={items} />
          ) : (
            <EmptyState>
              <h2>برای این جست‌وجو محصولی پیدا نشد</h2>
              <button onClick={() => apply(new URLSearchParams())}>
                نمایش همه محصولات
              </button>
            </EmptyState>
          )}
        </div>
      </div>
      {open && matchMedia("(max-width: 63.99em)").matches && (
        <Dialog
          className="filter-dialog"
          title="فیلترها"
          close={() => toggle(false)}
        >
          {filters}
        </Dialog>
      )}
    </>
  );
}
