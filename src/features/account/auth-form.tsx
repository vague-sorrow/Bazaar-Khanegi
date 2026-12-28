"use client";
import { useState, type FormEvent } from "react";
import {
  Eye,
  EyeOff,
  UserRound,
  ShieldCheck,
  ArrowLeft,
  LockKeyhole,
} from "lucide-react";
import {
  validateAuth,
  type LocalAuthRequest,
  type LocalAccountId,
} from "@/domain/local-auth";

export function AuthForm({
  authenticate,
  onSuccess,
  disabled,
  temporary,
}: {
  authenticate: (request: LocalAuthRequest) => Promise<LocalAccountId>;
  onSuccess: (id: LocalAccountId) => void;
  disabled: boolean;
  temporary: boolean;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [visible, setVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const blocked = submitting || disabled || temporary;
  function switchMode(next: "login" | "register") {
    setMode(next);
    setError("");
    setPassword("");
    setVisible(false);
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (blocked) return;
    setSubmitting(true);
    setError("");
    try {
      const request = validateAuth(
        mode === "login"
          ? { mode, username, password }
          : { mode, username, password, displayName },
      );
      const id = await authenticate(request);
      setPassword("");
      onSuccess(id);
    } catch (err) {
      setError(
        err instanceof Error && /[آ-ی]/.test(err.message)
          ? err.message
          : "ورود یا ثبت حساب انجام نشد. دوباره تلاش کنید.",
      );
    } finally {
      setSubmitting(false);
    }
  }
  return (
    <div className="auth-form-card">
      <div className="auth-form-intro">
        <span className="auth-emblem">
          <UserRound size={25} aria-hidden="true" />
        </span>
        <div>
          <h2>ورود به بازار خانگی</h2>
          <p>
            با حساب خود خرید کنید، آگهی ثبت کنید و با سازندگان در ارتباط باشید.
          </p>
        </div>
      </div>
      <div className="auth-mode" aria-label="نوع ورود">
        <button
          type="button"
          aria-pressed={mode === "login"}
          disabled={blocked}
          onClick={() => switchMode("login")}
        >
          ورود
        </button>
        <button
          type="button"
          aria-pressed={mode === "register"}
          disabled={blocked}
          onClick={() => switchMode("register")}
        >
          ثبت‌نام
        </button>
      </div>
      <form onSubmit={submit} className="auth-fields" autoComplete="off">
        {mode === "register" && (
          <label htmlFor="auth-display-name">
            نام نمایشی
            <input
              id="auth-display-name"
              type="text"
              name="displayName"
              placeholder="نام دلخواه شما"
              autoComplete="nickname"
              required
              minLength={2}
              maxLength={60}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              disabled={blocked}
            />
          </label>
        )}
        <label htmlFor="auth-username">
          نام کاربری
          <input
            id="auth-username"
            aria-label="نام کاربری"
            aria-describedby="auth-username-hint"
            type="text"
            name="username"
            dir="ltr"
            placeholder="home-maker"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            minLength={3}
            maxLength={32}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={blocked}
          />
          <small id="auth-username-hint">
            با حروف انگلیسی؛ شماره تماس یا ایمیل لازم نیست.
          </small>
        </label>
        <label htmlFor="auth-password">
          رمز عبور
          <span className="auth-password-box">
            <input
              id="auth-password"
              aria-label="رمز عبور"
              type={visible ? "text" : "password"}
              name="password"
              dir="ltr"
              placeholder="حداقل ۸ نویسه"
              autoComplete={
                mode === "register" ? "new-password" : "current-password"
              }
              required
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={blocked}
            />
            <button
              type="button"
              onClick={() => setVisible(!visible)}
              aria-label={visible ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
              aria-pressed={visible}
              disabled={blocked}
            >
              {visible ? (
                <EyeOff size={18} aria-hidden="true" />
              ) : (
                <Eye size={18} aria-hidden="true" />
              )}
            </button>
          </span>
        </label>
        {temporary && (
          <p className="auth-validation" role="alert">
            در حالت موقت، فقط حساب‌های آماده در دسترس‌اند.
          </p>
        )}
        {error && (
          <p className="auth-validation" role="alert">
            {error}
          </p>
        )}
        <button
          type="submit"
          className="primary auth-submit"
          disabled={blocked}
          aria-busy={submitting}
        >
          {submitting
            ? "در حال بررسی…"
            : mode === "login"
              ? "ورود به حساب"
              : "ساخت حساب"}{" "}
          <ArrowLeft size={18} aria-hidden="true" />
        </button>
      </form>
      <div className="auth-note">
        <ShieldCheck size={20} aria-hidden="true" />
        <p>
          این حساب فقط روی همین مرورگر فعال است و ورود اینترنتی ندارد. از رمز
          تازه و اختصاصی استفاده کنید؛ اطلاعات شخصی وارد نکنید.
        </p>
        <LockKeyhole className="auth-note-lock" size={15} aria-hidden="true" />
      </div>
    </div>
  );
}
