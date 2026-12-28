"use client";
import { useState } from "react";
import {
  DirectoryActions,
  DirectorySearch,
} from "@/components/directory-controls";
import { Search, Store } from "lucide-react";
import { useMarket } from "@/app/providers";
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
        <div className="makers-directory-title">
          <span className="makers-directory-icon">
            <Store aria-hidden="true" />
          </span>
          <div>
            <h1>همه سازنده‌ها</h1>
            <p>با آدم‌هایی که این محصولات را می‌سازند آشنا شو</p>
          </div>
        </div>
        <DirectoryActions />
        <DirectorySearch
          maker
          query={query}
          setQuery={setQuery}
          label="جست‌وجوی سازنده‌ها"
          placeholder="نام سازنده یا شهر"
          count={fa(makers.length) + " سازنده"}
        />
      </header>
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
