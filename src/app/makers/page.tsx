"use client";
import { useState } from "react";
import Link from "next/link";
import { Search, X, ArrowLeft, Store } from "lucide-react";
import { useMarket } from "@/app/providers";
import { Back } from "@/components/shell";
import { search } from "@/domain/catalog";
import { fa, normalize } from "@/domain/format";
import {
  MakerSpotGrid,
  orderMakers,
} from "@/features/discovery/maker-spot-grid";
import "./makers.css";

export default function Makers() {
  const { data } = useMarket();
  const [query, setQuery] = useState("");
  const items = search(data, new URLSearchParams());
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const makers = orderMakers(data.makers).filter((m) =>
    words.every((word) =>
      normalize([m.name, m.city, m.bio].join(" ")).includes(word),
    ),
  );
  return (
    <div className="makers-directory">
      <header className="makers-directory-header">
        <Back fallback="/" />
        <div className="makers-directory-title">
          <span className="makers-directory-icon">
            <Store aria-hidden="true" />
          </span>
          <div>
            <h1>همه سازنده‌ها</h1>
            <p>با آدم‌هایی که این محصولات را می‌سازند آشنا شو</p>
          </div>
        </div>
        <Link href="/browse/" className="section-link">
          همه محصولات <ArrowLeft aria-hidden="true" />
        </Link>
      </header>
      <div className="makers-directory-tools">
        <div className="makers-directory-search">
          <Search aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="جست‌وجوی سازنده‌ها"
            placeholder="نام سازنده یا شهر"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="پاک کردن جست‌وجو"
            >
              <X aria-hidden="true" />
            </button>
          )}
        </div>
        <span role="status" aria-live="polite">
          {fa(makers.length)} سازنده
        </span>
      </div>
      {makers.length ? (
        <MakerSpotGrid makers={makers} items={items} directory />
      ) : (
        <div className="makers-directory-empty">
          <Search aria-hidden="true" />
          <h2>سازنده‌ای پیدا نشد</h2>
          <p>نام دیگری یا شهر موردنظرت را جست‌وجو کن.</p>
          {query && (
            <button className="btn" type="button" onClick={() => setQuery("")}>
              حذف جست‌وجو
            </button>
          )}
        </div>
      )}
    </div>
  );
}
