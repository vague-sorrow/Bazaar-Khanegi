"use client";
import Link from "@/components/navigation-feedback";
import { useMarket } from "../providers";
import { Photo } from "@/components/photo";
import { Price } from "@/components/product-card";
import { SignIn, Result } from "@/features/listings/controls";
import { Back } from "@/components/shell";
import { fa } from "@/domain/format";
import { FileText, Package, Plus, Pencil, Pause, Play, Trash2, Info, ArrowLeft } from "lucide-react";
import "./mine.css";

export default function Mine() {
  const { data, act, busy } = useMarket();
  if (!data.account) return <SignIn intent="mine" />;
  const own = data.listings.filter((l) => l.makerId === data.account?.makerId);
  const activeCount = own.filter((l) => l.status === "active").length;
  return (
    <section className="work mine-page">
      <div className="mine-back"><Back fallback="/account/" /></div>
      <div className="mine-heading">
        <div>
          <h1>آگهی‌های من</h1>
          <p>محصولات و پیش‌نویس‌های خود را مدیریت کنید.</p>
        </div>
        <Link className="btn primary mine-new" href="/publish/">
          <Plus aria-hidden="true" /> ثبت آگهی
        </Link>
      </div>
      <div className="mine-overview" aria-label="خلاصه آگهی‌ها">
        <div><span>منتشرشده</span><strong>{fa(own.length)}</strong></div>
        <div><span>فعال</span><strong>{fa(activeCount)}</strong></div>
        <div><span>متوقف</span><strong>{fa(own.length - activeCount)}</strong></div>
        <div><span>پیش‌نویس</span><strong>{fa(data.drafts.length)}</strong></div>
      </div>
      {data.unseen.map((r) => (
        <Result key={r.operationId} {...r} />
      ))}
      <section className="mine-section" aria-labelledby="mine-drafts-title">
        <div className="mine-section-head">
          <h2 id="mine-drafts-title"><FileText aria-hidden="true" /> پیش‌نویس‌ها <span className="mine-count">{fa(data.drafts.length)}</span></h2>
        </div>
        {!data.drafts.length && <p className="mine-empty">هنوز پیش‌نویسی ندارید.</p>}
        <div className="mine-grid">
          {data.drafts.map((d) => (
            <div className="entry mine-entry" key={d.id}>
              <div className="mine-entry-main">
                {d.photos.length > 0 ? (
                  <Photo photo={d.photos[0]} listingId={d.listingId} small width="110" height="88" alt="" />
                ) : <span className="mine-placeholder"><FileText aria-hidden="true" /></span>}
                <div className="mine-entry-copy">
                  <h3>{d.fields.title || "بدون عنوان"}</h3>
                  <div className="mine-meta"><span>{d.listingId ? "ویرایش" : "آگهی جدید"} · گام {fa(d.step)}</span><span className="mine-status mine-status-draft">پیش‌نویس</span></div>
                  {d.savedAt && <small className="mine-date">آخرین ذخیره: {new Date(d.savedAt).toLocaleString("fa-IR")}</small>}
                </div>
              </div>
              <div className="actions mine-actions">
                <Link className="btn mine-action mine-draft-continue" href={d.listingId ? "/edit/?id=" + d.listingId : "/publish/?draft=" + d.id}>
                  <Pencil aria-hidden="true" /> <span className="mine-draft-label">ادامه پیش‌نویس</span>
                </Link>
                <button className="mine-danger" disabled={busy} onClick={() => {
                  if (confirm("پیش‌نویس حذف شود؟ آگهی منتشرشده تغییر نمی‌کند."))
                    void act({ type: "discard", id: d.id, version: d.draftVersion });
                }}>
                  <Trash2 aria-hidden="true" /> حذف پیش‌نویس
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="mine-section" aria-labelledby="mine-published-title">
        <div className="mine-section-head">
          <h2 id="mine-published-title"><Package aria-hidden="true" /> منتشرشده <span className="mine-count">{fa(own.length)}</span></h2>
        </div>
        {!own.length && <div className="mine-empty mine-empty-products"><div><strong>هنوز آگهی منتشر نکرده‌اید.</strong><span>با ثبت اولین محصول، فروشگاه خانگی خودتان را راه بیندازید.</span></div><Link className="btn primary" href="/publish/">ثبت آگهی جدید</Link></div>}
        <div className="mine-grid">
          {own.map((l) => {
            const d = data.drafts.find((d) => d.listingId === l.id), active = l.status === "active";
            return (
              <div className="entry mine-entry" key={l.id} id={l.id}>
                <div className="mine-entry-main">
                  <Photo photo={l.photos[0]} listingId={l.id} width="110" height="88" alt="" small />
                  <div className="mine-entry-copy">
                    <h3><Link href={"/listing/?id=" + l.id}>{l.title}</Link></h3>
                    <div className="mine-meta"><span>{l.city}</span><span className={"mine-status " + (active ? "mine-status-active" : "mine-status-paused")}>{active ? "فعال" : "موقتاً ناموجود"}</span></div>
                    <Price item={l} />
                  </div>
                </div>
                <div className="actions mine-actions">
                  <Link className="btn mine-action" href={"/edit/?id=" + l.id}><Pencil aria-hidden="true" /> ویرایش</Link>
                  <button className="mine-action" disabled={busy} onClick={() => act({ type: "status", id: l.id, version: l.version, status: active ? "unavailable" : "active" })}>
                    {active ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />} {active ? "توقف عرضه" : "فعال‌سازی مجدد"}
                  </button>
                  {data.blocked.includes(l.id) ? (
                    <div className="mine-blocked" role="status"><span className="mine-blocked-icon"><Info size={19} aria-hidden="true"/></span><div className="mine-blocked-copy"><strong>درخواست باز دارید</strong><span>برای حذف آگهی، ابتدا درخواست‌ها را تعیین تکلیف کنید.</span></div><Link href={"/requests/?view=received&listing=" + l.id} className="mine-blocked-link">بررسی درخواست‌های باز <ArrowLeft size={15} aria-hidden="true"/></Link></div>
                  ) : (
                    <button className="mine-danger" disabled={busy} onClick={() => {
                      if (confirm("آگهی «" + l.title + "» و پیش‌نویس ویرایش آن برای همیشه حذف شوند؟ این کار برگشت‌پذیر نیست."))
                        void act({ type: "delete", id: l.id, version: l.version, draftId: d?.id ?? "", draftVersion: d?.draftVersion ?? 0 });
                    }}>
                      <Trash2 aria-hidden="true" /> حذف آگهی
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </section>
  );
}
