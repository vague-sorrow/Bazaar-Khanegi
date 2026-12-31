"use client";
import {
  Heart,
  UserRoundPen,
  ClipboardList,
  MessagesSquare,
  Store,
  ChevronLeft,
  ChevronDown,
  Sparkles,
  LogOut,
  Repeat2,
  UserRound,
  ShieldCheck,
  Plus,
  BellRing,
  PackageCheck,
  FilePenLine,
  CircleCheck,
  ArrowUpLeft,
  LifeBuoy,
  type LucideIcon,
} from "lucide-react";
import { Photo, accountPortrait } from "@/components/photo";
import Link from "@/components/navigation-feedback";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useMarketRouter as useRouter } from "@/components/navigation-feedback";
import { useMarket } from "@/app/providers";
import { accounts } from "@/domain/seed";
import { Back } from "@/components/shell";
import { fa } from "@/domain/format";
import { isOpen, statuses } from "@/domain/request";
import { cardUrl } from "@/features/inbox/shared";
import "./dashboard.css";
import "./auth-form.css";
import { AuthForm } from "./auth-form";
import { isLocalId, type LocalAccountId } from "@/domain/local-auth";
function AccountAction({
  icon: Icon,
  href,
  title,
  subtitle,
  count,
}: {
  icon: LucideIcon;
  href: string;
  title: string;
  subtitle: string;
  count?: number;
}) {
  return (
    <Link
      className="account-action"
      href={href}
      aria-label={title}
      aria-description={
        subtitle + (count === undefined ? "" : "، " + fa(count) + " مورد")
      }
    >
      <span className="account-icon">
        <Icon aria-hidden="true" />
      </span>
      <span className="account-action-copy">
        <strong>{title}</strong>
        <small>{subtitle}</small>
      </span>
      {count !== undefined && (
        <span className="account-count" aria-hidden="true">
          {fa(count)}
        </span>
      )}
      <ChevronLeft className="account-chevron" size={18} aria-hidden="true" />
    </Link>
  );
}
export function Account() {
  const { data, logout } = useMarket(),
    a = data.account,
    m = data.makers.find((m) => m.id === a?.makerId);
  const own = a?.makerId
    ? data.listings.filter((l) => l.makerId === a.makerId)
    : [];
  const listings = own.length;
  const active = own.filter((l) => l.status === "active").length;
  const paused = listings - active;
  const received = a?.makerId
    ? data.cards.filter((c) => c.snapshot.makerId === a.makerId)
    : [];
  const sent = a ? data.cards.filter((c) => c.snapshot.buyerId === a.id) : [];
  const openReceived = received.filter((c) => isOpen(c.status));
  const openSent = sent.filter((c) => isOpen(c.status));
  const buyingThreads = data.threads.filter((t) => t.buyerId === a?.id);
  const sellingThreads = data.threads.filter((t) => t.makerId === a?.makerId);
  const unreadFor = (ids: string[]) =>
    data.events.filter(
      (e) => ids.includes(e.threadId) && data.unread.includes(e.seq),
    ).length;
  const buyingUnread = unreadFor(buyingThreads.map((t) => t.id));
  const sellingUnread = unreadFor(sellingThreads.map((t) => t.id));
  const hasSelling =
    listings > 0 ||
    data.drafts.length > 0 ||
    received.length > 0 ||
    sellingThreads.length > 0;
  const recent = [...received, ...sent]
    .sort((x, y) => Date.parse(y.time) - Date.parse(x.time))
    .slice(0, 3);
  const tasks = [
    ...(data.unread.length
      ? [
          {
            icon: MessagesSquare,
            title: "پیام‌های خوانده‌نشده",
            detail: "گفت‌وگوها را بررسی کنید",
            count: data.unread.length,
            href: "/inbox/?filter=unread",
          },
        ]
      : []),
    ...(openReceived.length
      ? [
          {
            icon: ClipboardList,
            title: "درخواست‌های دریافتی باز",
            detail: "نیاز به بررسی یا هماهنگی",
            count: openReceived.length,
            href: "/requests/?view=received",
          },
        ]
      : []),
    ...(data.drafts.length
      ? [
          {
            icon: FilePenLine,
            title: "پیش‌نویس‌های ناتمام",
            detail: "ادامهٔ ثبت یا ویرایش آگهی",
            count: data.drafts.length,
            href: "/mine/",
          },
        ]
      : []),
  ];
  return (
    <section className="account-hub">
      <div className="account-heading">
        <h1>حساب من</h1>
        {!a && <p>محصولات مورد علاقه‌تان را ذخیره کنید و با سازنده‌ها در ارتباط باشید.</p>}
      </div>
      <div className="account-layout">
        <div className="account-hero">
          <div className="account-identity">
            <span className="account-avatar">
              {accountPortrait(a?.photo, a?.makerId, a?.id) ? (
                <Photo photo={accountPortrait(a?.photo, a?.makerId, a?.id)!} width="88" height="88" alt="" />
              ) : a ? (
                <span>{a.displayName[0]}</span>
              ) : (
                <UserRound aria-hidden="true" />
              )}
            </span>
            <div>
              {!a && <span className="account-kicker">به بازار خوش آمدید</span>}
              <h2>{a ? a.displayName : "حساب خود را انتخاب کنید"}</h2>
              {a && !isLocalId(a.id) && (
                <small>
                  شناسهٔ حساب <bdi>{a.id}</bdi>
                </small>
              )}
              {!a && <p>برای ثبت آگهی، درخواست سفارش و گفت‌وگو وارد شوید.</p>}
            </div>
          </div>
          {m && (
            <Link className="account-shop" href={"/maker/?id=" + m.id}>
              <Store aria-hidden="true" />
              <span>
                <strong>{m.name}</strong>
                <small>{m.city} · مشاهده صفحهٔ سازنده</small>
              </span>
              <ChevronLeft size={18} aria-hidden="true" />
            </Link>
          )}
          {a && listings === 0 && (
            <p className="account-first-listing">هنوز آگهی ندارید</p>
          )}
          {!a && (
            <Link
              href="/login/?intent=account"
              id="choose"
              className="btn primary"
            >
              انتخاب حساب
            </Link>
          )}
          {a && (
            <div className="account-profile-actions">
              <Link href="/account/profile/" className="btn account-edit">
                <UserRoundPen size={18} aria-hidden="true" /> ویرایش پروفایل
              </Link>
              <Link
                href="/publish/"
                className="btn primary"
                aria-label="ثبت آگهی جدید"
              >
                <Plus size={20} aria-hidden="true" /> ثبت آگهی جدید
              </Link>
              <Link href="/browse/" className="btn">
                کشف محصولات
              </Link>
            </div>
          )}

        </div>
        <div className="account-sections">
          {a && (
            <section
              className="account-priority"
              aria-label="کارهای نیازمند پیگیری"
            >
              <div className="account-priority-heading">
                <span className="dashboard-icon">
                  <BellRing aria-hidden="true" size={21} />
                </span>
                <div>
                  <h2>کارهای نیازمند پیگیری</h2>
                  <p>از اینجا شروع کنید.</p>
                </div>
              </div>
              {tasks.length ? (
                <div className="dashboard-tasks">
                  {tasks.map(({ icon: Icon, title, detail, count, href }) => (
                    <Link
                      className="dashboard-task"
                      href={href}
                      key={title}
                      aria-label={title + "، " + fa(count) + " مورد"}
                    >
                      <Icon aria-hidden="true" size={21} />
                      <span>
                        <strong>{title}</strong>
                        <small>{detail}</small>
                      </span>
                      <b>{fa(count)}</b>
                      <ChevronLeft size={18} aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="dashboard-clear">
                  <CircleCheck size={24} aria-hidden="true" />
                  <div>
                    <strong>فعلاً موردی برای پیگیری ندارید</strong>
                    <small>
                      پیام‌های جدید، درخواست‌های باز و پیش‌نویس‌ها اینجا ظاهر
                      می‌شوند.
                    </small>
                  </div>
                </div>
              )}
            </section>
          )}
          {a && (
            <section
              className="account-group dashboard-overview"
              aria-label="نمای کلی فعالیت"
            >
              <div className="account-group-title">
                <h2>نمای کلی فعالیت</h2>
                <span>وضعیت فعلی</span>
              </div>
              <div className="dashboard-metrics">
                <div className="dashboard-metric-group">
                  <h3>خرید</h3>
                  <div>
                    <Link
                      href="/requests/?view=sent"
                      className="dashboard-metric"
                    >
                      <ClipboardList size={20} aria-hidden="true" />
                      <strong>{fa(openSent.length)}</strong>
                      <span>درخواست ارسالی باز</span>
                    </Link>
                    <Link href="/saved/" className="dashboard-metric">
                      <Heart size={20} aria-hidden="true" />
                      <strong>{fa(data.saved.length)}</strong>
                      <span>محصول ذخیره‌شده</span>
                    </Link>
                  </div>
                </div>
                <div className="dashboard-metric-group">
                  <h3>فروش</h3>
                  <div>
                    <Link href="/mine/" className="dashboard-metric">
                      <Store size={20} aria-hidden="true" />
                      <strong>{fa(active)}</strong>
                      <span>آگهی فعال</span>
                    </Link>
                    <Link
                      href="/requests/?view=received"
                      className="dashboard-metric"
                    >
                      <PackageCheck size={20} aria-hidden="true" />
                      <strong>{fa(openReceived.length)}</strong>
                      <span>درخواست دریافتی باز</span>
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          )}
          {a && recent.length > 0 && (
            <section className="account-group" aria-label="درخواست‌های اخیر">
              <div className="account-group-title">
                <h2>درخواست‌های اخیر</h2>
                <Link
                  className="section-link"
                  href={
                    "/requests/?view=" +
                    (received.length && !sent.length ? "received" : "sent")
                  }
                >
                  همه درخواست‌ها <ArrowUpLeft size={15} aria-hidden="true" />
                </Link>
              </div>
              <div className="dashboard-recent">
                {recent.map((c) => {
                  const incoming = c.snapshot.makerId === a.makerId;
                  return (
                    <Link
                      key={c.id}
                      href={cardUrl(c)}
                      className="dashboard-order"
                    >
                      <span className="dashboard-item-icon">
                        <PackageCheck size={20} aria-hidden="true" />
                      </span>
                      <span className="dashboard-order-text">
                        <strong>{c.snapshot.title}</strong>
                        <small>
                          {incoming
                            ? "دریافتی از " + c.snapshot.buyer
                            : "ارسالی به " + c.snapshot.maker}{" "}
                          · {new Date(c.time).toLocaleDateString("fa-IR")}
                        </small>
                      </span>
                      <b className={"state " + c.status}>
                        {statuses[c.status]}
                      </b>
                      <ChevronLeft size={16} aria-hidden="true" />
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
          <section className="account-group" aria-label="خریدهای من">
            <div className="account-group-title">
              <h2>خریدهای من</h2>
              <span>فعالیت‌های شما</span>
            </div>
            <AccountAction
              icon={Heart}
              href="/saved/"
              title="ذخیره‌شده‌ها"
              subtitle="محصولاتی که پسندیده‌اید"
              count={data.saved.length}
            />
            {a && (
              <>
                <AccountAction
                  icon={MessagesSquare}
                  href="/inbox/?role=buy"
                  title="گفت‌وگوهای خرید"
                  subtitle={
                    buyingUnread
                      ? fa(buyingUnread) + " پیام خوانده‌نشده"
                      : "پیام‌ها و ارتباط با سازنده‌ها"
                  }
                  count={buyingThreads.length}
                />
                <AccountAction
                  icon={ClipboardList}
                  href="/requests/?view=sent"
                  title="درخواست‌های خرید"
                  subtitle="پیگیری وضعیت و هماهنگی سفارش"
                  count={sent.length}
                />
              </>
            )}
          </section>
          {a && (
            <section className="account-group" aria-label="مدیریت فروش">
              <div className="account-group-title">
                <h2>مدیریت فروش</h2>
                <Link href="/publish/" className="section-link">
                  <Plus size={16} aria-hidden="true" /> ثبت آگهی
                </Link>
              </div>
              {!hasSelling ? (
                <div className="dashboard-seller-start">
                  <Store size={26} aria-hidden="true" />
                  <div>
                    <strong>فروش محصولات‌تان را شروع کنید</strong>
                    <p>
                      با ثبت اولین آگهی، سفارش‌ها و پیام‌های خریداران اینجا دیده
                      می‌شوند.
                    </p>
                  </div>
                  <Link className="btn primary" href="/publish/">
                    ثبت اولین آگهی
                  </Link>
                </div>
              ) : (
                <>
                  <AccountAction
                    icon={Store}
                    href="/mine/"
                    title="آگهی‌ها و پیش‌نویس‌ها"
                    subtitle={
                      fa(active) +
                      " فعال · " +
                      fa(paused) +
                      " ناموجود · " +
                      fa(data.drafts.length) +
                      " پیش‌نویس"
                    }
                    count={listings}
                  />
                  <AccountAction
                    icon={FilePenLine}
                    href="/mine/"
                    title="پیش‌نویس‌های من"
                    subtitle="آگهی‌هایی که هنوز منتشر نشده‌اند یا در حال ویرایش‌اند"
                    count={data.drafts.length}
                  />
                  <AccountAction
                    icon={PackageCheck}
                    href="/requests/?view=received"
                    title="درخواست‌های دریافتی"
                    subtitle="سفارش‌های پیشنهادی خریداران"
                    count={received.length}
                  />
                  <AccountAction
                    icon={MessagesSquare}
                    href="/inbox/?role=sell"
                    title="گفت‌وگوهای فروش"
                    subtitle={
                      sellingUnread
                        ? fa(sellingUnread) + " پیام خوانده‌نشده"
                        : "پیام‌ها و هماهنگی با مشتریان"
                    }
                    count={sellingThreads.length}
                  />
                </>
              )}
            </section>
          )}
          {a && (
            <section
              className="account-group account-session"
              aria-label="حساب و دسترسی"
            >
              <div className="account-group-title">
                <h2>حساب و دسترسی</h2>
              </div>
              <div className="account-session-actions">
                <Link
                  href="/login/?intent=account"
                  id="choose"
                  className="section-link"
                >
                  <Repeat2 size={18} aria-hidden="true" /> تغییر حساب
                </Link>
                <button onClick={logout}>
                  <LogOut size={18} aria-hidden="true" /> خروج
                </button>
              </div>
            </section>
          )}
          <section className="account-group" aria-label="راهنما">
            <div className="account-group-title">
              <h2>راهنما</h2>
            </div>
            <AccountAction
              icon={LifeBuoy}
              href="/support/"
              title="راهنما و پشتیبانی"
              subtitle="پرسش‌های رایج و ثبت درخواست پشتیبانی"
            />
          </section>
        </div>
      </div>
    </section>
  );
}
export function Login() {
  const { data, act, busy, cancel, authenticate, temporary } = useMarket(),
    p = useSearchParams(),
    router = useRouter();
  const intent = p.get("intent") || "account",
    item = data.listings.find((l) => l.id === p.get("id"));
  const product = ["request", "chat"].includes(intent);
  const draft = p.get("draft");
  const valid = product
    ? item?.status === "active"
    : intent === "edit"
      ? !!item
      : intent === "publish"
        ? draft === null || /^[a-f0-9-]{36}$/.test(draft)
        : ["account", "inbox", "requests", "mine", "profile"].includes(intent);
  const pending = data.pending.find((p) => p.action.type === "login");
  const [demoOpen, setDemoOpen] = useState(false);
  const showDemo = demoOpen || temporary;
  function navigate(id: (typeof accounts)[number]["id"] | LocalAccountId) {
    router.replace(
      product && item && item.status === "active"
        ? data.choices.find((a) => a.id === id)?.makerId === item.makerId
          ? "/mine/#" + item.id
          : (intent === "chat" ? "/inbox/?listing=" : "/request/?listing=") +
            encodeURIComponent(item.id)
        : intent === "inbox"
          ? "/inbox/" +
            (p.get("thread")
              ? "?thread=" +
                encodeURIComponent(p.get("thread")!) +
                (p.get("request")
                  ? "&request=" + encodeURIComponent(p.get("request")!)
                  : "")
              : "")
          : intent === "requests"
            ? "/requests/?view=" +
              (p.get("view") === "received" ? "received" : "sent")
            : intent === "publish"
              ? "/publish/" + (draft ? "?draft=" + draft : "")
              : intent === "edit"
                ? "/edit/?id=" + encodeURIComponent(item!.id)
                : intent === "mine"
                  ? "/mine/"
                  : intent === "profile"
                    ? "/account/profile/"
                    : "/account/",
    );
  }
  async function login(
    id: (typeof accounts)[number]["id"],
    operationId?: string,
  ) {
    if (await act({ type: "login", id }, operationId)) navigate(id);
  }
  return (
    <section className="auth-page">
      <div className="auth-heading">
        <Back fallback="/" />
        <h1>ورود و ثبت‌نام</h1>
        <p>از یک حساب محلی برای گشت‌وگذار و تجربه بازار استفاده کنید.</p>
      </div>
      {!valid ? (
        <div className="panel">
          <p role="alert">مقصد معتبر نیست یا دیگر در دسترس نیست.</p>
          <Link href="/">خانه</Link>
        </div>
      ) : (
        <>
          {pending && pending.action.type === "login" && (
            <aside className="auth-pending">
              ورود ناتمام
              <button
                disabled={busy}
                onClick={() => {
                  if (pending.action.type === "login")
                    void login(pending.action.id, pending.operationId);
                }}
              >
                تلاش دوباره
              </button>
              <button
                disabled={busy}
                onClick={() => cancel(pending.operationId, pending.action)}
              >
                لغو اقدام
              </button>
            </aside>
          )}
          <div className="auth-layout">
            <AuthForm
              authenticate={authenticate}
              onSuccess={navigate}
              disabled={busy || !!pending}
              temporary={temporary}
            />
            <div className="auth-ready-card">
              <div className="auth-demo-intro"><span className="auth-demo-icon"><Sparkles size={21} aria-hidden="true" /></span><h2>بدون ساخت حساب</h2></div>
              <p>
                با حساب‌های آماده و بدون رمز می‌توانید امکانات بازار را امتحان
                کنید. این حساب‌ها ساختگی‌اند و پیام یا سفارش واقعی ارسال
                نمی‌شود.
              </p>
              <button type="button" className="auth-demo-toggle" aria-expanded={showDemo} aria-controls="auth-demo-choices" disabled={temporary} onClick={() => setDemoOpen(!demoOpen)}>
                <span>امتحان امکانات</span><ChevronDown size={19} aria-hidden="true" />
              </button>
              <div className="auth-choices" id="auth-demo-choices" hidden={!showDemo}>
                {data.choices
                  .filter((a) => accounts.some((sample) => sample.id === a.id))
                  .map((a) => (
                    <button
                      className="account-choice"
                      key={a.id}
                      data-testid={"demo-account-" + a.id}
                      disabled={busy || !!pending}
                      onClick={() => login(a.id)}
                    >
                      <i aria-hidden="true" className="choice-avatar">{accountPortrait(data.makers.find(m => m.id === a.makerId)?.photo, a.makerId, a.id) ? <Photo photo={accountPortrait(data.makers.find(m => m.id === a.makerId)?.photo, a.makerId, a.id)!} width="44" height="44" alt="" /> : a.displayName[0]}</i>
                      <span>
                        <strong>
                          {a.displayName}
                        </strong>
                        <small>
                          {data.makers.find((m) => m.id === a.makerId)?.name ||
                            "حساب خریدار · امکان ثبت محصول"}
                        </small>
                      </span>
                      <ChevronLeft size={19} aria-hidden="true" />
                    </button>
                  ))}
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
