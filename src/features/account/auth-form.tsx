"use client";
import { useState, type FormEvent } from "react";
import { Eye, EyeOff, ArrowLeft, TriangleAlert, LoaderCircle } from "lucide-react";
import { validateAuth, type LocalAuthRequest, type LocalAccountId } from "@/domain/local-auth";

type FieldKey = "display-name" | "username" | "password";

export function AuthForm({ authenticate, onSuccess, disabled, temporary }: {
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
  const [fieldError, setFieldError] = useState<{ field: FieldKey; message: string } | null>(null);
  const blocked = submitting || disabled || temporary;
  const isRegister = mode === "register";
  function clearError(field: FieldKey) {
    if (fieldError?.field === field) setFieldError(null);
    setError("");
  }
  function switchMode(next: "login" | "register") {
    if (mode === next) return;
    setMode(next);
    setError("");
    setFieldError(null);
    setPassword("");
    setVisible(false);
  }
  function showFieldError(field: FieldKey, message: string) {
    setFieldError({ field, message });
    requestAnimationFrame(() => document.getElementById("auth-" + field)?.focus());
  }
  function fieldProps(field: FieldKey, hint?: string) {
    const invalid = fieldError?.field === field;
    return {
      "aria-invalid": invalid || undefined,
      "aria-describedby": [hint, invalid && "auth-" + field + "-error"].filter(Boolean).join(" ") || undefined,
    };
  }
  function feedback(field: FieldKey) {
    return fieldError?.field === field ? (
      <small className="form-inline-error" id={"auth-" + field + "-error"} role="alert">
        <TriangleAlert size={15} aria-hidden="true" />{fieldError.message}
      </small>
    ) : null;
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (blocked) return;
    setError("");
    setFieldError(null);
    let request: LocalAuthRequest;
    try {
      request = validateAuth(mode === "login" ? { mode, username, password } : { mode, username, password, displayName });
    } catch (err) {
      const message = err instanceof Error ? err.message : "اطلاعات واردشده معتبر نیست.";
      const field = message.startsWith("نام کاربری") ? "username" : message.startsWith("رمز عبور") ? "password" : message.startsWith("نام نمایشی") ? "display-name" : null;
      if (field) showFieldError(field, message);
      else setError(message);
      return;
    }
    setSubmitting(true);
    try {
      const id = await authenticate(request);
      setPassword("");
      onSuccess(id);
    } catch (err) {
      const message = err instanceof Error && /[آ-ی]/.test(err.message)
        ? err.message : "ورود یا ثبت حساب انجام نشد. دوباره تلاش کنید.";
      if (message === "این نام کاربری قبلاً ثبت شده است.") showFieldError("username", message);
      else setError(message);
    } finally { setSubmitting(false); }
  }
  return (
    <div className="auth-form-card">
      <div className="auth-form-intro">
        <span className="auth-emblem"><img src="/brand-mark.svg" width="46" height="46" alt="" /></span>
        <div>
          <h2>{isRegister ? "به جمع ما خوش آمدید" : "خوش برگشتید"}</h2>
          <p>{isRegister ? "با یک حساب محلی، دنیای سازنده‌ها را کشف کنید." : "دنیای ساخته‌های دست و دل، منتظر شماست."}</p>
        </div>
      </div>
      <div className="auth-mode" role="group" aria-label="نوع ورود" data-mode={mode}>
        <span className="auth-mode-indicator" aria-hidden="true" />
        <button type="button" aria-pressed={!isRegister} disabled={blocked} onClick={() => switchMode("login")}>ورود</button>
        <button type="button" aria-pressed={isRegister} disabled={blocked} onClick={() => switchMode("register")}>ثبت‌نام</button>
      </div>
      <form onSubmit={submit} className="auth-fields" noValidate autoComplete="off">
        {isRegister && (
          <label htmlFor="auth-display-name" className="field">
            نام نمایشی
            <input id="auth-display-name" aria-label="نام نمایشی" type="text" name="displayName" placeholder="نام دلخواه شما" autoComplete="off" required minLength={2} maxLength={60} {...fieldProps("display-name")} value={displayName} onChange={(e) => { setDisplayName(e.target.value); clearError("display-name"); }} disabled={blocked} />
            {feedback("display-name")}
          </label>
        )}
        <label htmlFor="auth-username" className="field">
          نام کاربری
          <input id="auth-username" aria-label="نام کاربری" {...fieldProps("username", "auth-username-hint")} type="text" name="username" dir="ltr" placeholder="home-maker" autoComplete="off" autoCapitalize="none" spellCheck={false} required minLength={3} maxLength={32} value={username} onChange={(e) => { setUsername(e.target.value); clearError("username"); }} disabled={blocked} />
          {feedback("username")}
          <small id="auth-username-hint">با حروف انگلیسی؛ شماره تماس یا ایمیل لازم نیست.</small>
        </label>
        <label htmlFor="auth-password" className="field">
          رمز عبور
          <span className="auth-password-box">
            <input id="auth-password" aria-label="رمز عبور" {...fieldProps("password", "auth-password-hint")} type={visible ? "text" : "password"} name="password" dir="ltr" placeholder="••••••••" autoComplete="new-password" required minLength={8} maxLength={128} value={password} onChange={(e) => { setPassword(e.target.value); clearError("password"); }} disabled={blocked} />
            <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"} aria-pressed={visible} disabled={blocked}>{visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}</button>
          </span>
          {feedback("password")}
          <small id="auth-password-hint">حداقل ۸ نویسه، فقط برای این حساب آزمایشی.</small>
        </label>
        {temporary && <p className="auth-validation" role="alert">در حالت موقت، فقط حساب‌های آماده در دسترس‌اند.</p>}
        {error && <p className="auth-validation" role="alert">{error}</p>}
        <button type="submit" className="primary auth-submit" disabled={blocked} aria-busy={submitting}>
          <span>{submitting ? "در حال بررسی…" : isRegister ? "ساخت حساب" : "ورود به حساب"}</span>
          {submitting ? <LoaderCircle className="auth-spinner" size={18} aria-hidden="true" /> : <ArrowLeft size={17} aria-hidden="true" />}
        </button>
        <p className="auth-note">ورود آزمایشی و محلی؛ اطلاعات شخصی یا رمز واقعی وارد نکنید.</p>
      </form>
    </div>
  );
}
