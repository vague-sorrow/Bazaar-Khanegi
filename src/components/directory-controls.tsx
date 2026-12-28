"use client";
import { Search, X, ArrowRight, ArrowLeft } from "lucide-react";
import Link from "@/components/navigation-feedback";

export function DirectoryActions({ category = false }: { category?: boolean }) {
  const style = "section-link" + (category ? " category-directory-nav" : "");
  return (
    <div className="directory-actions">
      <Link href="/" className={style}>
        خانه <ArrowRight aria-hidden="true" />
      </Link>
      <Link href="/browse/" className={style}>
        همه محصولات <ArrowLeft aria-hidden="true" />
      </Link>
    </div>
  );
}

export function DirectorySearch({
  query,
  setQuery,
  label,
  placeholder,
  count,
  maker = false,
}: {
  query: string;
  setQuery: (query: string) => void;
  label: string;
  placeholder: string;
  count: string;
  maker?: boolean;
}) {
  return (
    <div className="directory-tools">
      <div
        className={
          "directory-search" + (maker ? " makers-directory-search" : "")
        }
      >
        <Search aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label={label}
          placeholder={placeholder}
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
        {count}
      </span>
    </div>
  );
}
