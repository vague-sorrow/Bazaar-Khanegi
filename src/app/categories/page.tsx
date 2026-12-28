import Link from "next/link";
import { ChevronLeft, ArrowRight } from "lucide-react";
import { categories } from "@/domain/categories";
import { fa } from "@/domain/format";
import "./category-directory.css";
export default function CategoryDirectory() {
  return (
    <section className="category-directory" aria-labelledby="directory-title">
      <div className="category-directory-header">
        <div>
          <Link href="/" className="section-link">
            خانه <ArrowRight aria-hidden="true" />
          </Link>
          <h1 id="directory-title">دسته‌بندی محصولات</h1>
          <p>از میان {fa(categories.length)} دسته، محصول دلخواهت را پیدا کن.</p>
        </div>
        <Link className="btn primary" href="/browse/">
          همه محصولات <ChevronLeft aria-hidden="true" />
        </Link>
      </div>
      <div className="category-directory-grid">
        {categories.map((c, i) => (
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
              {Object.entries(c.children).map(([leaf, label]) => (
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
    </section>
  );
}
