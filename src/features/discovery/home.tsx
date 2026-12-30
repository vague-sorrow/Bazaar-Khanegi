"use client";
import { useState } from "react";
import {
  ArrowLeft,
  Plus,
  SlidersHorizontal,
  ChevronLeft,
  Gift,
  Sparkles,
  Store,
  LifeBuoy,
} from "lucide-react";
import { search } from "@/domain/catalog";
import { useMarket } from "@/app/providers";
import Link from "@/components/navigation-feedback";
import { Products } from "@/components/product-card";
import { Future } from "@/components/shell";
import { HeroHeading, CategoryRail, HeroMosaic } from "./home-motion";
import { MakerSpotGrid, orderMakers } from "./maker-spot-grid";
export default function Home() {
  const { data } = useMarket(),
    items = search(data, new URLSearchParams());
  const [heroPaused, setHeroPaused] = useState(false);
  const orderedMakers = orderMakers(data.makers, true);
  return (
    <>
      <section className="hero" data-motion-paused={heroPaused}>
        <div className="hero-copy">
          <HeroHeading
            paused={heroPaused}
            onPause={() => setHeroPaused((p) => !p)}
          />
          <p>
            دست‌سازه‌ها و خوراکی‌های خانگی را کشف کن، مستقیم با سازنده‌ها در
            ارتباط باش و محصول دلخواهت را سفارش بده.
          </p>
          <div className="actions">
            <Link className="btn primary" href="/browse/">
              کشف محصولات <ArrowLeft />
            </Link>
            <Future intent="publish">ثبت محصول <Plus aria-hidden="true" size={20} /></Future>
          </div>
        </div>
        <HeroMosaic paused={heroPaused} />
      </section>
      <CategoryRail />
      <section>
        <div className="row home-section-head">
          <div>
            <h2>تازه‌های بازار</h2>
            <small>از سازنده‌های مستقل، در شهرهای مختلف ایران</small>
          </div>
          <Link className="section-link" href="/browse/?panel=1">
            جست‌وجو و فیلتر <SlidersHorizontal aria-hidden="true" />
          </Link>
        </div>
        <div className="actions collections">
          <Link className="btn" href="/browse/">
            همه محصولات
          </Link>
          <Link className="btn" href="/browse/?gift=1">
            <Gift />
            هدیه‌های خاص
          </Link>
          <Link className="btn" href="/browse/?supply=custom">
            <Sparkles />
            سفارشی
          </Link>
          <Link className="btn" href="/browse/?send=1">
            آماده ارسال
          </Link>
          <Link className="btn" href="/browse/?panel=city">
            محصولات محلی
          </Link>
        </div>
        <Products items={items.slice(0, 4)} />
      </section>
      {orderedMakers.length > 0 && (
        <section
          className="maker-discovery"
          aria-labelledby="maker-discovery-title"
        >
          <div className="maker-section-head home-section-head">
            <div>
              <h2 id="maker-discovery-title">با سازنده‌ها آشنا شو</h2>
              <p>آدم‌هایی خلاق، پشت محصولاتی که دوست داری.</p>
            </div>
            <Link className="section-link maker-expand" href="/makers/">
              همه سازنده‌ها <ChevronLeft aria-hidden="true" />
            </Link>
          </div>
          <MakerSpotGrid makers={orderedMakers.slice(0, 3)} items={items} />
        </section>
      )}
      <section className="more-products-section">
        <h2>محصولات بیشتر</h2>
        <Products items={items.slice(4, 12)} />
        <div className="more-products-action">
          <Link className="btn browse-all-cta" href="/browse/">
            دیدن همه محصولات <ArrowLeft aria-hidden="true" />
          </Link>
        </div>
      </section>
      <div className="home-action-cards">
        <section
          className="home-seller-cta"
          aria-labelledby="home-seller-title"
        >
          <div className="home-seller-copy">
            <div className="home-seller-icon">
              <Store aria-hidden="true" />
            </div>
            <div>
              <h2 id="home-seller-title">تو هم سازنده‌ای؟</h2>
              <p>
                محصولات خانگی‌ات را معرفی کن و مستقیم با مشتری‌ها در ارتباط باش.
              </p>
            </div>
          </div>
          <Future primary intent="publish">
            ثبت آگهی <ArrowLeft aria-hidden="true" />
          </Future>
        </section>
        <section
          className="home-support-cta"
          aria-labelledby="home-support-title"
        >
          <div className="home-support-copy">
            <span className="home-support-icon">
              <LifeBuoy aria-hidden="true" />
            </span>
            <div>
              <h2 id="home-support-title">نیاز به راهنمایی داری؟</h2>
              <p>پاسخ سؤال‌هایت را پیدا کن یا درخواست پشتیبانی ثبت کن.</p>
            </div>
          </div>
          <Link href="/support/" className="section-link home-support-link">
            راهنما و پشتیبانی <ArrowLeft aria-hidden="true" />
          </Link>
        </section>
      </div>
    </>
  );
}
