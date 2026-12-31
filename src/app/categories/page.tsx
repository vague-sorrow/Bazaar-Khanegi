"use client";
import { useState } from "react";
import { DirectoryActions, DirectorySearch } from "@/components/directory-controls";
import Link from "@/components/navigation-feedback";
import { ArrowLeft, ChevronDown, LayoutGrid, Search } from "lucide-react";
import { categories } from "@/domain/categories";
import { fa, normalize } from "@/domain/format";
import "./category-directory.css";

export default function CategoryDirectory() {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const searching = words.length > 0;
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

  function toggleCategory(id: string) {
    setExpanded((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <section className="category-directory category-editorial" aria-labelledby="directory-title">
      <header className="category-directory-header">
        <div className="category-directory-title">
          <span className="category-directory-icon">
            <LayoutGrid aria-hidden="true" />
          </span>
          <div>
            <h1 id="directory-title">دسته‌بندی محصولات</h1>
            <p>محصول دلخواهت را از میان {fa(categories.length)} دسته پیدا کن</p>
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
          {visible.map(({ c, i, children }) => {
            const isOpen = searching || expanded.has(c.id);
            const childrenId = "category-children-" + c.id;
            return (
              <article key={c.id} className="category-directory-card" aria-labelledby={"category-title-" + c.id}>
                <Link
                  className="category-directory-card-head"
                  href={"/browse/?category=" + c.id}
                >
                  <span className="category-card-photo">
                    <img
                      src={"/photos/" + i + ".webp"}
                      alt=""
                      width="480"
                      height="320"
                      loading={i < 3 ? "eager" : "lazy"}
                      decoding="async"
                    />
                  </span>
                  <div className="category-card-intro">
                    <h2 id={"category-title-" + c.id}>{c.title}</h2>
                    <span className="category-card-action">
                      همه محصولات این دسته <ArrowLeft size={16} aria-hidden="true" />
                    </span>
                  </div>
                </Link>
                {!searching && (
                  <button
                    className="category-children-toggle"
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={childrenId}
                    onClick={() => toggleCategory(c.id)}
                  >
                    <span>{fa(children.length)} زیردسته</span>
                    <ChevronDown size={18} aria-hidden="true" />
                  </button>
                )}
                <div
                  id={childrenId}
                  className={"category-directory-children" + (isOpen ? " is-open" : "")}
                >
                  {children.map(([leaf, label]) => (
                    <Link
                      className="category-child-link"
                      key={leaf}
                      href={"/browse/?category=" + c.id + "&leaf=" + leaf}
                    >
                      {label}
                    </Link>
                  ))}
                </div>
              </article>
            );
          })}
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

