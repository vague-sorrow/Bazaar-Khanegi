"use client";

import { useState } from "react";
import {
  Heart,
  Search,
  X,
  ArrowLeft,
  LockKeyhole,
  PackageX,
  Bookmark,
} from "lucide-react";
import Link from "@/components/navigation-feedback";
import { EmptyState } from "@/components/controls";
import { useMarket } from "../providers";
import { Products, Save } from "@/components/product-card";
import { categories } from "@/domain/categories";
import { fa, normalize } from "@/domain/format";
import "./saved.css";

type Availability = "all" | "active" | "unavailable" | "deleted";
const labels: Record<Availability, string> = {
  all: "همه",
  active: "در حال عرضه",
  unavailable: "موقتاً ناموجود",
  deleted: "حذف‌شده",
};
const queryText = (text: string) => normalize(text).toLocaleLowerCase("fa-IR");
const categoryOf = (leaf: string) => categories.find((c) => c.children[leaf]);

export default function Saved() {
  const { data } = useMarket();
  return <SavedContent key={data.account?.id ?? "guest"} />;
}

function SavedContent() {
  const { data } = useMarket();
  const [query, setQuery] = useState("");
  const [availability, setAvailability] = useState<Availability>("all");
  const [category, setCategory] = useState("");
  const saved = new Set(data.saved);
  const items = data.listings.filter((l) => saved.has(l.id));
  const deleted = data.deleted.filter((l) => saved.has(l.id));
  const activeCount = items.filter((l) => l.status === "active").length;
  const filters: { value: Availability; count: number }[] = [
    { value: "all", count: items.length + deleted.length },
    { value: "active", count: activeCount },
    { value: "unavailable", count: items.length - activeCount },
    { value: "deleted", count: deleted.length },
  ];
  const usedCategories = categories.filter(
    (c) => c.id === category || items.some((l) => Boolean(c.children[l.leaf])),
  );
  const tokens = queryText(query).split(" ").filter(Boolean);
  const matches = (parts: string[]) => {
    const text = queryText(parts.join(" "));
    return tokens.every((token) => text.includes(token));
  };
  const visible = items.filter((l) => {
    if (availability !== "all" && l.status !== availability) return false;
    const group = categoryOf(l.leaf);
    if (category && group?.id !== category) return false;
    const maker = data.makers.find((m) => m.id === l.makerId);
    return matches([
      l.title,
      maker?.name ?? "",
      l.city,
      group?.title ?? "",
      group?.children[l.leaf] ?? "",
    ]);
  });
  const visibleDeleted =
    !category &&
    (availability === "all" || availability === "deleted") &&
    matches(["آگهی حذف شده است", "حذف‌شده"])
      ? deleted
      : [];
  const total = items.length + deleted.length;
  const resultCount = visible.length + visibleDeleted.length;
  const hasFilters = Boolean(
    tokens.length || category || availability !== "all",
  );
  const reset = () => {
    setQuery("");
    setAvailability("all");
    setCategory("");
  };

  return (
    <section className="saved-hub" aria-labelledby="saved-title">
      <div className="saved-heading">
        <div className="saved-heading-main">
          <span className="saved-heading-icon">
            <Heart size={28} aria-hidden="true" />
          </span>
          <div>
            <h1 id="saved-title">ذخیره‌شده‌ها</h1>
            <p>
              {fa(total)} آگهی ذخیره‌شده ·{" "}
              {data.account?.displayName || "مهمان"}
            </p>
          </div>
        </div>
        {total > 0 && (
          <Link className="section-link saved-discover" href="/browse/">
            کشف محصولات <ArrowLeft size={18} aria-hidden="true" />
          </Link>
        )}
      </div>


      {!total ? (
        <EmptyState>
          <div className="saved-empty-content">
            <span className="saved-empty-icon">
              <Heart size={36} aria-hidden="true" />
            </span>
            <h2>هنوز محصولی ذخیره نکرده‌اید</h2>
            <p className="saved-empty-description">
              با زدن قلب روی هر آگهی، آن را برای بعد اینجا نگه دارید.
            </p>
            <Link className="btn primary" href="/browse/">
              کشف محصولات <ArrowLeft size={18} aria-hidden="true" />
            </Link>
          </div>
        </EmptyState>
      ) : (
        <>
          <div className="saved-controls">
            <div className="saved-filter-group">
              <label
                className="saved-filter-label"
                htmlFor="saved-search-input"
              >
                جست‌وجو در ذخیره‌شده‌ها
              </label>
              <div className="saved-search">
                <Search size={20} aria-hidden="true" />
                <input
                  id="saved-search-input"
                  type="search"
                  aria-label="جست‌وجو در ذخیره‌شده‌ها"
                  placeholder="نام محصول، سازنده یا شهر…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                {query && (
                  <button
                    type="button"
                    className="saved-search-clear"
                    aria-label="پاک‌کردن جست‌وجو"
                    onClick={() => setQuery("")}
                  >
                    <X size={18} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
            <div
              className="saved-filter-group"
              role="group"
              aria-label="وضعیت آگهی"
            >
              <span className="saved-filter-label">وضعیت</span>
              <div className="saved-filter-options">
                {filters.map(({ value, count }) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={availability === value}
                    onClick={() => {
                      setAvailability(value);
                      if (value === "deleted") setCategory("");
                    }}
                  >
                    {labels[value]}{" "}
                    <span className="saved-filter-count">{fa(count)}</span>
                  </button>
                ))}
              </div>
            </div>
            {(usedCategories.length > 1 || category) &&
              availability !== "deleted" && (
                <div
                  className="saved-filter-group"
                  role="group"
                  aria-label="دسته‌بندی ذخیره‌شده‌ها"
                >
                  <label className="saved-category-select">
                    <span className="saved-filter-label">دسته‌بندی</span>
                    <select
                      aria-label="دسته‌بندی ذخیره‌شده‌ها"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      <option value="">همه دسته‌ها</option>
                      {usedCategories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
          </div>
          <div className="saved-results-head">
            <h2 aria-live="polite">
              {fa(resultCount)} از {fa(total)} آگهی
            </h2>
            {hasFilters && (
              <button type="button" className="saved-reset" onClick={reset}>
                پاک‌کردن فیلترها <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
          {!resultCount ? (
            <EmptyState>
              <div className="saved-empty-content">
                <span className="saved-empty-icon">
                  <Search size={30} aria-hidden="true" />
                </span>
                <h2>آگهی مطابق این فیلترها پیدا نشد.</h2>
                <p className="saved-empty-description">
                  جست‌وجو یا وضعیت و دسته‌بندی را تغییر دهید.
                </p>
                <button type="button" className="btn" onClick={reset}>
                  نمایش همه ذخیره‌شده‌ها
                </button>
              </div>
            </EmptyState>
          ) : (
            <>
              {visible.length > 0 && <Products items={visible} />}
              {visibleDeleted.length > 0 && (
                <section
                  className="saved-deleted"
                  aria-label="آگهی‌های حذف‌شده"
                >
                  <h2>
                    <PackageX size={20} aria-hidden="true" /> آگهی‌های حذف‌شده
                  </h2>
                  {visibleDeleted.map((l) => (
                    <div className="saved-deleted-row" key={l.id}>
                      <span className="saved-deleted-icon">
                        <Bookmark size={20} aria-hidden="true" />
                      </span>
                      <div>
                        <strong>آگهی حذف شده است</strong>
                        <p>
                          این آگهی دیگر در بازار نیست؛ می‌توانید آن را از فهرست
                          خود بردارید.
                        </p>
                      </div>
                      <Save id={l.id} />
                    </div>
                  ))}
                </section>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
