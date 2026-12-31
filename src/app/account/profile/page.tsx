"use client";
import { useState } from "react";
import Link from "@/components/navigation-feedback";
import { ActivityFeedback } from "@/components/navigation-feedback";
import { ArrowRight, UserRound, UserRoundPen, Store, Save, ShieldCheck } from "lucide-react";
import { Photo, makerPortrait, accountPortrait } from "@/components/photo";
import "./profile.css";
import { useMarket } from "@/app/providers";
import {
  fields,
  ErrorList,
  Images,
  SignIn,
  useWarning,
  type Files,
} from "@/features/listings/controls";
import { text } from "@/domain/categories";
export default function Profile() {
  const { data } = useMarket();
  return data.account ? <Form key={data.account.id} /> : <SignIn intent="profile" />;
}
function Form() {
  const { data, busy, act } = useMarket(),
    a = data.account!,
    m = data.makers.find((x) => x.id === a.makerId);
  const pending = data.pending.find((p) => p.action.type === "profile")?.action;
  const prior = pending?.type === "profile" ? pending : undefined;
  const [v, set] = useState<Record<string, string>>({
    displayName: prior?.displayName ?? a.displayName,
    name: prior?.business?.name ?? m?.name ?? "",
    makerCity: prior?.business?.city ?? m?.city ?? "",
    bio: prior?.business?.bio ?? m?.bio ?? "",
  });
  const [photo, pick] = useState(prior ? prior.photo : a.photo),
    [business, logo] = useState(prior ? prior.business?.photo : m?.photo),
    [files, keep] = useState<Files>(new Map()),
    [processing, process] = useState(false);
  const [version, base] = useState(prior?.version ?? a.version ?? 0),
    [dirty, mark] = useState(!!prior),
    [errors, validate] = useState<Record<string, string>>({});
  const field = fields(
    v,
    (x) => {
      mark(true);
      set(x);
      validate({});
    },
    errors,
  );

  const matches =
    a.displayName === v.displayName.trim() &&
    a.photo === photo &&
    (!m ||
      (m.name === v.name.trim() &&
        m.city === v.makerCity.trim() &&
        m.bio === v.bio.trim() &&
        m.photo === business));
  const stale = !matches && (a.version ?? 0) !== version;
  useWarning((dirty && !matches) || processing);
  async function save() {
    const issues: Record<string, string> = {};
    if (!text(v.displayName)) issues.displayName = "نام نمایشی لازم است";
    if (m && !text(v.name)) issues.name = "نام کسب‌وکار لازم است";
    if (m && !text(v.makerCity)) issues.makerCity = "شهر پروفایل لازم است";
    validate(issues);
    if (Object.keys(issues).length) return;
    if (
      await act(
        {
          type: "profile",
          id: a.id,
          version,
          displayName: v.displayName,
          photo,
          business: m
            ? { name: v.name, city: v.makerCity, bio: v.bio, photo: business }
            : undefined,
        },
        undefined,
        files,
      )
    ) {
      mark(false);
      base(version + 1);
      keep(new Map());
    }
  }
  return (
    <section className="work profile-work">
      <header className="profile-heading">
        <Link href="/account/" className="btn profile-back">
          <ArrowRight size={18} aria-hidden="true" /> بازگشت به حساب
        </Link>
        <div className="profile-heading-copy">
          <span className="profile-title-icon"><UserRoundPen size={25} aria-hidden="true" /></span>
          <div><h1>ویرایش پروفایل</h1><p>نام و تصویر خود را به‌روز کنید.</p></div>
        </div>
      </header>
      <ErrorList errors={errors} />
      {stale && (
        <div role="alert" className="profile-stale">
          پروفایل تغییر کرده است. نام فعلی {a.displayName} · {m?.name} {m?.city}
          <button className="btn"
            onClick={() => {
              if (confirm("ورودی فعلی روی نسخه تازه اعمال شود؟")) base(a.version ?? 0);
            }}
          >
            بازبینی و ادامه
          </button>
        </div>
      )}
      <fieldset
        className="stage profile-stage"
        disabled={processing || busy || data.pending.some((p) => p.action.type === "profile")}
      >
        <ActivityFeedback active={processing} label="در حال آماده‌سازی تصویر…"/>
        <section className="profile-card profile-account-card">
          <div className="profile-card-heading">
            <span><UserRound size={20} aria-hidden="true" /></span>
            <div><h2>اطلاعات حساب</h2><p>نام و تصویر حساب شما</p></div>
          </div>
          <div className={"profile-media" + (photo ? " has-photo" : " no-photo")}>
            {!photo && <div className="profile-avatar">
              {accountPortrait(undefined, m?.id, a.id) ? <Photo photo={accountPortrait(undefined, m?.id, a.id)!} width="88" height="88" alt="" /> : <UserRound size={32} aria-hidden="true" />}
            </div>}
            <Images
              label="تصویر حساب"
              files={files}
              processing={process}
              photos={photo ? [photo] : []}
              onChange={([x], map) => {
                keep(map);
                mark(true);
                pick(x as string);
              }}
            />
          </div>
          <div className="profile-fields">
            {field("displayName", "نام نمایشی حساب *")}
          </div>
        </section>
        <section className="profile-card">
          <div className="profile-card-heading">
            <span><Store size={20} aria-hidden="true" /></span>
            <div><h2>پروفایل عمومی سازنده</h2><p>آنچه خریداران درباره کسب‌وکار شما می‌بینند</p></div>
          </div>
          {m ? (
            <>
              <div className={"profile-media" + (business ? " has-photo" : " no-photo")}>
                {!business && <div className="profile-avatar profile-business-avatar">
                  {makerPortrait(undefined, m.id) ? <Photo photo={makerPortrait(undefined,m.id)!} width="88" height="88" alt="" /> : <Store size={32} aria-hidden="true" />}
                </div>}
                <Images
                  label="تصویر کسب‌وکار"
                  files={files}
                  processing={process}
                  photos={business ? [business] : []}
                  onChange={([x], map) => {
                    keep(map);
                    mark(true);
                    logo(x as string);
                  }}
                />
              </div>
              <div className="profile-fields profile-business-fields">
                {field("name", "نام کسب‌وکار *")}
                {field("makerCity", "شهر پروفایل *")}
                <div className="profile-bio">{field("bio", "معرفی کوتاه (اختیاری)", "long")}</div>
              </div>
            </>
          ) : <p className="profile-empty">پروفایل سازنده با اولین انتشار ساخته می‌شود.</p>}
        </section>
        <div className="profile-footer">
          
          <button className="btn primary profile-save" disabled={stale || !dirty || matches} onClick={save}>
            <Save size={19} aria-hidden="true" /> ذخیره تغییرات
          </button>
        </div>
      </fieldset>
    </section>
  );
}

