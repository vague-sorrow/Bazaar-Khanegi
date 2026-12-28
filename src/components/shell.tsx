"use client";
import Link from "@/components/navigation-feedback";
import { BrandWordmark } from "@/components/brand-wordmark";
import { usePathname, useSearchParams } from "next/navigation";
import { useMarketRouter as useRouter } from "@/components/navigation-feedback";
import { useEffect, useRef, useState } from "react";
import { CityPicker } from "@/components/city-picker";
import {
  ArrowRight,
  Heart,
  MapPin,
  ChevronDown,
  Search,
  House,
  LayoutGrid,
  Plus,
  MessagesSquare,
  UserRound,
} from "lucide-react";
import { cities } from "@/domain/catalog";
import {
  selectedCities,
  citySelectionLabel,
  writeCities,
} from "@/domain/locations";
import { useMarket } from "@/app/providers";
import { isOpen } from "@/domain/request";
import { fa } from "@/domain/format";
export function Future({
  intent,
  children,
  id = "",
  primary = false,
}: {
  intent: string;
  children: React.ReactNode;
  id?: string;
  primary?: boolean;
}) {
  const { data } = useMarket();

  const router = useRouter();
  const path = usePathname();
  const currentInbox =
    intent === "inbox" && ["/inbox/", "/request/", "/requests/"].includes(path);
  const style = primary ? "btn primary" : "btn";
  if (data.account && intent === "mine" && id)
    return (
      <button className={style} onClick={() => router.push("/mine/#" + id)}>
        {children}
      </button>
    );
  if (data.account && ["publish", "mine", "profile"].includes(intent))
    return (
      <Link
        className={style}
        href={intent === "profile" ? "/account/profile/" : "/" + intent + "/"}
      >
        {children}
      </Link>
    );
  if (!data.account)
    return (
      <Link
        className={style}
        aria-current={currentInbox ? "page" : undefined}
        href={"/login/?intent=" + intent + (id ? "&id=" + id : "")}
      >
        {children}
      </Link>
    );
  if (intent === "chat" || intent === "request") {
    const thread = data.threads.find(
      (t) => t.listingId === id && t.buyerId === data.account!.id,
    );
    const card = data.cards.find(
      (c) => c.threadId === thread?.id && isOpen(c.status),
    );
    const url =
      intent === "chat"
        ? thread
          ? "/inbox/?thread=" + thread.id
          : "/inbox/?listing=" + id
        : card
          ? "/inbox/?thread=" + card.threadId + "&request=" + card.id
          : "/request/?listing=" + id;
    return (
      <button className={style} onClick={() => router.push(url)}>
        {intent === "request" && card
          ? "مشاهده درخواست باز"
          : intent === "request" &&
              data.cards.some((c) => c.threadId === thread?.id)
            ? "درخواست جدید"
            : children}
      </button>
    );
  }
  return (
    <Link
      className={style}
      aria-current={currentInbox ? "page" : undefined}
      href={intent === "requests" ? "/requests/?view=sent" : "/inbox/"}
    >
      {children}
    </Link>
  );
}
export function Back({ fallback = "/browse/" }: { fallback?: string }) {
  const router = useRouter();
  return (
    <button
      className="link section-link"
      onClick={() =>
        history.state?.fromMarket ? router.back() : router.replace(fallback)
      }
    >
      بازگشت <ArrowRight aria-hidden="true" />
    </button>
  );
}
let origin = false;
function MarketFooter() {
  return (
    <footer className="market-footer">
      <div className="wrap market-footer-wrap">
        <div className="market-footer-main">
          <div className="market-footer-brand">
            <Link href="/" className="market-footer-name">
              <img src="/brand-mark.svg" alt="" width="42" height="42" className="brand-mark" />
              <BrandWordmark />
            </Link>
            <p>
              جایی برای کشف محصولات خاص و آشنایی با سازنده‌های مستقل سراسر
              ایران.
            </p>
          </div>
          <nav aria-label="پیوندهای بازار در پایین صفحه">
            <h2>کشف و خرید</h2>
            <Link href="/categories/">دسته‌بندی محصولات</Link>
            <Link href="/browse/">مرور بازار</Link>
            <Link className="footer-mobile-saved" href="/saved/">ذخیره‌شده‌ها</Link>
            <Link href="/browse/?panel=city">محصولات به تفکیک شهر</Link>
            <Link href="/support/">راهنما و پشتیبانی</Link>
          </nav>
          <nav aria-label="مدیریت حساب در پایین صفحه">
            <h2>برای سازنده‌ها</h2>
            <Link href="/account/">فضای کاربری</Link>
            <Link href="/mine/">مدیریت محصولات</Link>
            <Link href="/publish/">ایجاد آگهی</Link>
          </nav>
        </div>
        <div className="market-footer-bottom">
          <strong>بازار خانگی</strong>
          <small>
            جزئیات سفارش در گفت‌وگو با سازنده هماهنگ می‌شود؛ پرداخت آنلاین انجام
            نمی‌شود.
          </small>
        </div>
      </div>
    </footer>
  );
}
export function Shell({ children }: { children: React.ReactNode }) {
  const { data } = useMarket(),
    path = usePathname(),
    query = useSearchParams(),
    router = useRouter();
  const availableCities = cities(data);
  const city = selectedCities(query.getAll("city"), availableCities);
  const [cityOpen, setCityOpen] = useState(false);
  const searchForm = useRef<HTMLFormElement>(null);
  const cityFromRoute = path === "/browse/" && query.get("panel") === "city";
  const closeCity = () => {
    setCityOpen(false);
    if (cityFromRoute) {
      const p = new URLSearchParams(query.toString());
      p.delete("panel");
      router.replace("/browse/" + (p.size ? "?" + p : ""));
    }
  };
  const applyCity = (selected: string[]) => {
    const p = new URLSearchParams(path === "/browse/" ? query.toString() : "");
    p.delete("panel");
    writeCities(p, selected);
    const search =
      searchForm.current && new FormData(searchForm.current).get("q");
    if (typeof search === "string") {
      if (search.trim()) p.set("q", search.trim());
      else p.delete("q");
    }
    setCityOpen(false);
    const url = "/browse/" + (p.size ? "?" + p : "");
    if (cityFromRoute) router.replace(url);
    else router.push(url);
  };
  useEffect(() => {
    if (origin)
      history.replaceState({ ...history.state, fromMarket: true }, "");
    origin = false;
    const restore = () => {
      const s = history.state?.marketReturn;
      if (s)
        requestAnimationFrame(() => {
          (
            document.getElementById(s.id) ??
            Array.from(document.links).filter((a) => a.href === s.href)[s.index]
          )?.focus({ preventScroll: true });
          scrollTo(0, s.y);
        });
    };
    restore();
  }, [path, query]);
  const account = (
    <Link
      href="/account/"
      aria-current={
        ["/account/", "/account/profile/", "/mine/"].includes(path)
          ? "page"
          : undefined
      }
    >
      <UserRound />
      حساب من
    </Link>
  );
  const publish = (
    <Future intent="publish" primary>
      <Plus />
      ثبت آگهی
    </Future>
  );
  const inbox = (
    <Future intent="inbox">
      <MessagesSquare />
      گفت‌وگوها
      {data.unread.length > 0 && (
        <b
          className="counter"
          aria-label={fa(data.unread.length) + " خوانده‌نشده"}
        >
          {fa(data.unread.length)}
        </b>
      )}
    </Future>
  );
  return (
    <div
      onClickCapture={(e) => {
        const a = (e.target as Element).closest("a");
        if (
          a &&
          (a.pathname !== location.pathname ||
            (path === "/inbox/" && a.search !== location.search)) &&
          !e.ctrlKey &&
          !e.metaKey
        ) {
          history.replaceState(
            {
              ...history.state,
              marketReturn: {
                id: a.id,
                y: scrollY,
                href: a.href,
                index: Array.from(document.links)
                  .filter((l) => l.href === a.href)
                  .indexOf(a),
              },
            },
            "",
          );
          origin = true;
        }
      }}
    >
      <a className="skip" href="#content">
        رفتن به محتوا
      </a>
      <header className={["/", "/browse/", "/categories/", "/makers/"].includes(path) ? "market-header" : "market-header mobile-hide-market-header"}>
        <div className="wrap toolbar">
          <Link href="/" className="brand">
            <img src="/brand-mark.svg" alt="" width="40" height="40" className="brand-mark" />
            <BrandWordmark />
          </Link>
          <Link href="/categories/" className="header-categories-link" aria-current={path === "/categories/" ? "page" : undefined}>
            <LayoutGrid aria-hidden="true" size={19} /> دسته‌بندی‌ها
          </Link>
          <form
            role="search"
            ref={searchForm}
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget),
                p = new URLSearchParams(
                  path === "/browse/" ? query.toString() : "",
                );
              p.delete("panel");
              const q = String(form.get("q") ?? "").trim();
              if (q) p.set("q", q);
              else p.delete("q");
              writeCities(
                p,
                selectedCities(
                  form.getAll("city").map(String),
                  availableCities,
                ),
              );
              router.push("/browse/?" + p);
            }}
          >
            <button
              type="button"
              className="city primary"
              aria-label={"انتخاب شهر عرضه: " + citySelectionLabel(city)}
              aria-haspopup="dialog"
              aria-expanded={cityOpen || cityFromRoute}
              onClick={() => setCityOpen(true)}
            >
              <MapPin aria-hidden="true" />
              <span>{citySelectionLabel(city)}</span>
              <ChevronDown aria-hidden="true" />
            </button>
            {city.map((value) => (
              <input key={value} type="hidden" name="city" value={value} />
            ))}
            <div className="search">
              <input
                key={query.toString()}
                name="q"
                aria-label="جست‌وجوی محصولات"
                placeholder="دنبال چی می‌گردی؟"
                defaultValue={query.get("q") || ""}
              />
              <button className="primary" aria-label="جست‌وجو">
                <Search />
              </button>
            </div>
          </form>
          <Link
            href="/saved/"
            className="header-saved-link"
            aria-current={path === "/saved/" ? "page" : undefined}
          >
            <Heart />
            ذخیره‌ها
          </Link>
          <nav className="desktop" aria-label="ناوبری اصلی">
            {inbox}
            {account}
            {publish}
          </nav>
        </div>
      </header>
      {(cityOpen || cityFromRoute) && (
        <CityPicker
          cities={availableCities}
          value={city}
          close={closeCity}
          apply={applyCity}
        />
      )}
      <main
        className={
          "wrap" +
          (["/", "/browse/", "/categories/", "/listing/", "/maker/"].includes(
            path,
          )
            ? " market-content"
            : "")
        }
        id="content"
        tabIndex={-1}
      >
        {children}
      </main>
      {["/", "/browse/", "/categories/", "/listing/", "/maker/"].includes(
        path,
      ) && <MarketFooter />}
      {!["/publish/", "/edit/"].includes(path) && (
        <nav className="mobile" aria-label="ناوبری اصلی">
          <Link href="/" aria-current={path === "/" ? "page" : undefined}>
            <House />
            خانه
          </Link>
          <Link
            href="/browse/"
            aria-current={
              ["/browse/", "/categories/"].includes(path) ? "page" : undefined
            }
          >
            <Search />
            جست‌وجو
          </Link>
          {publish}
          {inbox}
          {account}
        </nav>
      )}
    </div>
  );
}
