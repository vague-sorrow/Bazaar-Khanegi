"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "@/components/navigation-feedback";
import { useMarket } from "@/app/providers";
import { SearchSelect } from "@/components/search-select";
import {
  LifeBuoy,
  MessageCircle,
  ShieldCheck,
  ChevronLeft,
} from "lucide-react";
import "./support.css";
const faq = [
  [
    "چطور محصول دلخواهم را پیدا کنم؟",
    "از جست‌وجو یا دسته‌بندی‌ها استفاده کنید. شهر، قیمت، نوع محصول و روش تحویل را هم می‌توانید فیلتر کنید.",
    "/browse/",
    "مرور محصولات",
  ],
  [
    "چطور با سازنده صحبت کنم؟",
    "صفحه محصول را باز کنید و گفت‌وگو با سازنده را بزنید. درباره قیمت، ویژگی‌ها یا زمان آماده‌سازی سؤال کنید.",
    "/inbox/",
    "گفت‌وگوها",
  ],
  [
    "درخواست سفارش چگونه ثبت می‌شود؟",
    "از صفحه محصول، درخواست سفارش را انتخاب کنید و تعداد و جزئیات موردنظر را بنویسید. پرداخت آنلاین در این بازار انجام نمی‌شود.",
    "/requests/",
    "درخواست‌های سفارش",
  ],
  [
    "چطور محصول خانگی خودم را معرفی کنم؟",
    "آگهی جدید بسازید، عکس، دسته‌بندی، قیمت و شرایط تحویل را وارد کنید. آگهی‌ها را از حساب خود مدیریت کنید.",
    "/publish/",
    "ثبت آگهی",
  ],
  [
    "اطلاعات من کجا ذخیره می‌شود؟",
    "حساب‌ها و اطلاعات فقط در همین مرورگر ذخیره می‌شوند. پاک‌کردن داده‌های سایت یا تغییر مرورگر ممکن است اطلاعات را از دسترس خارج کند. اطلاعات شخصی یا بانکی واقعی وارد نکنید.",
    "/account/",
    "حساب من",
  ],
] as const;
const topics = [
  "حساب و ورود",
  "آگهی و محصول",
  "درخواست سفارش",
  "گفت‌وگو",
  "مشکل فنی",
  "پیشنهاد و سایر موارد",
] as const;
type Ticket = {
  id: string;
  topic: string;
  subject: string;
  body: string;
  created: number;
};
const date = new Intl.DateTimeFormat("fa-IR", {
  dateStyle: "medium",
  timeStyle: "short",
});
function readTickets(prefix: string): Ticket[] {
  const rows: Ticket[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(prefix)) continue;
    try {
      const item: unknown = JSON.parse(localStorage.getItem(key) || "null");
      if (!item || typeof item !== "object") continue;
      const t = item as Partial<Ticket>;
      if (
        typeof t.id === "string" &&
        typeof t.topic === "string" &&
        typeof t.subject === "string" &&
        typeof t.body === "string" &&
        typeof t.created === "number" &&
        Number.isFinite(t.created) &&
        Math.abs(t.created) <= 8.64e15
      )
        rows.push(t as Ticket);
    } catch {
      /* Ignore malformed records, preserve other entries. */
    }
  }
  return rows.sort((a, b) => b.created - a.created);
}
function SupportRequests({ account }: { account: string }) {
  const prefix = `market.support.v1.${encodeURIComponent(account)}.`;
  const [topic, setTopic] = useState(""),
    [subject, setSubject] = useState(""),
    [body, setBody] = useState(""),
    [history, setHistory] = useState<Ticket[]>([]),
    [notice, setNotice] = useState(""),
    [error, setError] = useState(""),
    [fieldErrors, setFieldErrors] = useState<{ topic?: string; subject?: string; body?: string }>({});
  useEffect(() => {
    const refresh = () => {
      try {
        setHistory(readTickets(prefix));
      } catch {
        setError(
          "دسترسی به تاریخچه ممکن نیست؛ تنظیمات ذخیره‌سازی مرورگر را بررسی کنید.",
        );
      }
    };
    refresh();
    const listener = (e: StorageEvent) => {
      if (e.key === null || e.key.startsWith(prefix)) refresh();
    };
    window.addEventListener("storage", listener);
    return () => window.removeEventListener("storage", listener);
  }, [prefix]);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotice("");
    setError("");
    const issues: typeof fieldErrors = {};
    if (!topics.some((t) => t === topic)) issues.topic = "موضوع را انتخاب کنید.";
    if (subject.trim().length < 5 || subject.trim().length > 100) issues.subject = "عنوان باید ۵ تا ۱۰۰ حرف داشته باشد.";
    if (body.trim().length < 15 || body.trim().length > 1000) issues.body = "توضیح باید ۱۵ تا ۱٬۰۰۰ حرف داشته باشد.";
    setFieldErrors(issues);
    if (Object.keys(issues).length) {
      requestAnimationFrame(() => document.getElementById("support-" + Object.keys(issues)[0])?.focus());
      return;
    }
    try {
      const id = [...crypto.getRandomValues(new Uint32Array(2))]
        .map((n) => n.toString(36).padStart(7, "0"))
        .join("")
        .toUpperCase();
      const item = {
        id,
        topic,
        subject: subject.trim(),
        body: body.trim(),
        created: Date.now(),
      };
      localStorage.setItem(prefix + id, JSON.stringify(item));
      setHistory((old) => [item, ...old]);
      setTopic("");
      setSubject("");
      setBody("");
      setNotice("درخواست در همین مرورگر ذخیره شد.");
    } catch {
      setError("ذخیره درخواست ممکن نبود. متن شما حفظ شده؛ دوباره تلاش کنید.");
    }
  }
  return (
    <>
      <section
        className="support-panel support-compose"
        aria-labelledby="support-form-title"
      >
        <h2 id="support-form-title">
          <MessageCircle aria-hidden="true" /> ثبت درخواست پشتیبانی
        </h2>
        <p className="support-muted">
          موضوع و شرح مشکل را بنویسید تا بتوانید آن را در همین مرورگر نگه دارید.
        </p>
        <form onSubmit={submit} noValidate>
          <SearchSelect
            label="موضوع"
            value={topic}
            options={Object.fromEntries(topics.map(t => [t,t]))}
            onChange={(value) => { setTopic(value); setFieldErrors(old => ({ ...old, topic: undefined })); }}
            triggerId="support-topic" floating
            emptyLabel="موضوع را انتخاب کنید"
            invalid={!!fieldErrors.topic}
            describedBy={fieldErrors.topic ? "support-topic-error" : undefined}
          />
          {fieldErrors.topic && <small className="form-inline-error" id="support-topic-error" role="alert">{fieldErrors.topic}</small>}
          <label className="support-field">
            عنوان
            <input
              id="support-subject"
              aria-label="عنوان"
              aria-invalid={!!fieldErrors.subject || undefined}
              aria-describedby={fieldErrors.subject ? "support-subject-error" : undefined}
              required
              minLength={5}
              maxLength={100}
              value={subject}
              onChange={(e) => { setSubject(e.target.value); setFieldErrors(old => ({ ...old, subject: undefined })); }}
              placeholder="مثلاً مشکل در ثبت آگهی"
            />
            {fieldErrors.subject && <small className="form-inline-error" id="support-subject-error" role="alert">{fieldErrors.subject}</small>}
          </label>
          <label className="support-field">
            توضیح مشکل
            <textarea
              id="support-body"
              aria-label="توضیح مشکل"
              aria-invalid={!!fieldErrors.body || undefined}
              aria-describedby={fieldErrors.body ? "support-body-error" : undefined}
              required
              minLength={15}
              maxLength={1000}
              rows={5}
              value={body}
              onChange={(e) => { setBody(e.target.value); setFieldErrors(old => ({ ...old, body: undefined })); }}
              placeholder="مشکل را کوتاه و روشن توضیح دهید"
            />
            {fieldErrors.body && <small className="form-inline-error" id="support-body-error" role="alert">{fieldErrors.body}</small>}
          </label>
          <small className="support-count">
            {body.length.toLocaleString("fa-IR")} از ۱٬۰۰۰ حرف
          </small>
          <p className="support-warning">
            <ShieldCheck aria-hidden="true" />
            رمز، شماره تماس یا اطلاعات بانکی واقعی وارد نکنید. درخواست به
            پشتیبانی بیرونی ارسال نمی‌شود.
          </p>
          {error && (
            <p role="alert" id="support-error" className="support-error">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="support-status">
              {notice}
            </p>
          )}
          <button className="btn primary support-submit" type="submit">
            ذخیره درخواست
          </button>
        </form>
      </section>
      <section
        className="support-panel support-history"
        aria-labelledby="support-history-title"
      >
        <h2 id="support-history-title">
          درخواست‌های من{" "}
          <span className="support-number">
            {history.length.toLocaleString("fa-IR")}
          </span>
        </h2>
        {!history.length ? (
          <p className="support-empty">
            هنوز درخواستی در این مرورگر ذخیره نکرده‌اید.
          </p>
        ) : (
          <div className="support-entries">
            {history.map((t) => (
              <details key={t.id} className="support-ticket">
                <summary>
                  <span>
                    <strong>{t.subject}</strong>
                    <small>
                      {t.topic} · {date.format(new Date(t.created))}
                    </small>
                  </span>
                  <span className="support-tag">ذخیره محلی</span>
                </summary>
                <p className="support-note">{t.body}</p>
                <small className="support-code">
                  شناسه: <bdi>{t.id}</bdi>
                </small>
              </details>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
export default function SupportPage() {
  const { data, temporary } = useMarket();
  const account = data.account;
  return (
    <div className="support-page">
      <div className="support-hero">
        <div className="support-hero-icon">
          <LifeBuoy aria-hidden="true" />
        </div>
        <div>
          <h1>راهنما و پشتیبانی</h1>
          <p>
            برای استفاده از بازار خانگی، پاسخ سؤال‌هایتان را پیدا کنید یا
            درخواست پشتیبانی محلی ثبت کنید.
          </p>
        </div>
      </div>
      <div className="support-layout">
        <section
          className="support-panel support-faq"
          aria-labelledby="support-faq-title"
        >
          <h2 id="support-faq-title">سؤال‌های متداول</h2>
          <p className="support-muted">برای مشاهده پاسخ روی هر سؤال بزنید.</p>
          <div className="support-faq-list">
            {faq.map(([q, a, href, label]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
                <Link href={href}>
                  {label}
                  <ChevronLeft aria-hidden="true" />
                </Link>
              </details>
            ))}
          </div>
        </section>
        <div className="support-right">
          {temporary ? (
            <section className="support-panel">
              <h2>ثبت درخواست پشتیبانی</h2>
              <p>در حالت موقت امکان ذخیره پایدار درخواست وجود ندارد.</p>
            </section>
          ) : account ? (
            <SupportRequests key={account.id} account={account.id} />
          ) : (
            <section className="support-panel support-guest">
              <h2>
                <MessageCircle aria-hidden="true" /> ثبت درخواست پشتیبانی
              </h2>
              <p>
                برای ذخیره درخواست و مشاهده تاریخچه آن، ابتدا وارد حساب خود
                شوید.
              </p>
              <Link className="btn primary" href="/login/?intent=account">
                ورود به حساب
              </Link>
            </section>
          )}
          <aside className="support-local">
            <ShieldCheck aria-hidden="true" />
            <div>
              <strong>حریم خصوصی و ذخیره محلی</strong>
              <p>
                درخواست‌های این بخش فقط در همین مرورگر ثبت می‌شوند و به پشتیبانی
                بیرونی ارسال نمی‌شوند.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
