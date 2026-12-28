"use client";
import { useState } from "react";
import {
  DirectoryActions,
  DirectorySearch,
} from "@/components/directory-controls";
import Link from "@/components/navigation-feedback";
import { ChevronLeft, LayoutGrid, Search } from "lucide-react";
import { categories } from "@/domain/categories";
import { fa, normalize } from "@/domain/format";
import "./category-directory.css";
export default function CategoryDirectory() {
  const [query, setQuery] = useState("");
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const matches = (text: string) =>
    words.every((word) => normalize(text).includes(word));
  const visible = categories
    .map((c, i) => ({
      c,
      i,
      children: Object.entries(c.children).filter(
        ([, label]) => matches(c.title) || matches(c.title + " " + label),
      ),
    }))
    .filter(({ c, children }) => matches(c.title) || children.length);
  return (
    <section className="category-directory" aria-labelledby="directory-title">
      <header className="category-directory-header">
        <div className="category-directory-title">
          <span className="category-directory-icon">
            <LayoutGrid aria-hidden="true" />
          </span>
          <div>
            <h1 id="directory-title">دسته‌بندی محصولات</h1>
            <p>
              از میان {fa(categories.length)} دسته، محصول دلخواهت را پیدا کن.
            </p>
          </div>
        </div>
        <DirectoryActions category />
        <DirectorySearch
          query={query}
          setQuery={setQuery}
          label="جست‌وجوی دسته‌بندی‌ها"
          placeholder="نام دسته یا زیردسته"
          count={fa(visible.length) + " دسته"}
        />
      </header>
      {visible.length ? (
        <div className="category-directory-grid">
          {visible.map(({ c, i, children }) => (
            <article key={c.id} className="category-directory-card">
              <Link
                className="category-directory-card-head"
                href={"/browse/?category=" + c.id}
              >
                <img
                  src={"/photos/" + i + "-sm.webp"}
                  alt=""
                  width="120"
                  height="96"
                />
                <div>
                  <h2>{c.title}</h2>
                  <span>همه محصولات این دسته</span>
                </div>
                <ChevronLeft aria-hidden="true" />
              </Link>
              <div className="category-directory-children">
                {children.map(([leaf, label]) => (
                  <Link
                    className="category-child-link"
                    key={leaf}
                    href={"/browse/?category=" + c.id + "&leaf=" + leaf}
                  >
                    {label}
                    <ChevronLeft size={16} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="directory-empty">
          <Search aria-hidden="true" />
          <h2>دسته‌ای پیدا نشد</h2>
          <p>نام دسته یا زیردسته دیگری را جست‌وجو کن.</p>
          <button className="btn" type="button" onClick={() => setQuery("")}>
            پاک کردن جست‌وجو
          </button>
        </div>
      )}
    </section>
  );
}
