"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Languages, Moon, Sun, LockKeyhole, AlertCircle, Clock } from "lucide-react";
import { SuriixLogo } from "@/components/brand/suriix-logo";
import { useApp } from "@/providers/app-providers";

function useIdleReason(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).get("reason") === "idle",
    () => false
  );
}

export function LoginView() {
  const router = useRouter();
  const { theme, locale, toggleTheme, toggleLocale } = useApp();
  const isIdleLogout = useIdleReason();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isAr = locale === "ar";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, portal: "clinic" }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
        redirectTo?: string;
        user?: { role?: string };
      };

      if (!response.ok) {
        if (data.error === "DATABASE_NOT_CONFIGURED") {
          setError(
            isAr
              ? "قاعدة البيانات PostgreSQL غير متصلة حالياً (DATABASE_URL غير مضبوط). أضف الرابط في ملف .env وشغّل Prisma Migrations لتفعيل تسجيل الدخول الفعلي."
              : "PostgreSQL is not configured yet (DATABASE_URL is missing). Set DATABASE_URL in .env and run Prisma migrations to enable live sign-in."
          );
        } else if (data.error === "CLINIC_SUSPENDED") {
          setError(
            isAr
              ? "حساب العيادة معلق حالياً. يرجى التواصل مع إدارة Suriix."
              : "This clinic account is currently suspended. Please contact Suriix support."
          );
        } else {
          setError(
            isAr
              ? "اسم المستخدم أو كلمة المرور غير صحيحة."
              : "Invalid username or password."
          );
        }
        return;
      }

      try {
        window.localStorage.setItem("suriix-last-active-at", String(Date.now()));
      } catch {
        // Ignore storage errors
      }
      router.push(data.redirectTo || "/");
      router.refresh();
    } catch {
      setError(
        isAr
          ? "تعذّر الاتصال بالخادم. يرجى المحاولة مجدداً."
          : "Unable to reach the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="mb-6 flex w-full max-w-md items-center justify-between">
        <Link href="/">
          <SuriixLogo />
        </Link>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleLocale}
            className="flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-2.5 text-xs font-medium text-ink-secondary hover:text-ink"
          >
            <Languages className="h-4 w-4" strokeWidth={1.5} />
            <span>{isAr ? "EN" : "العربية"}</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink-secondary hover:text-ink"
            aria-label={theme === "dark" ? "Light mode" : "Dark mode"}
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>

      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <div className="mb-6 flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-accent-ink">
            <LockKeyhole className="h-4 w-4" strokeWidth={1.6} />
            <span className="text-xs font-medium">
              {isAr ? "الدخول المركزي الآمن" : "Secure Central Sign-In"}
            </span>
          </div>
          <h1 className="text-2xl font-medium text-ink">
            {isAr ? "تسجيل الدخول" : "Sign in"}
          </h1>
          <p className="text-sm text-ink-secondary">
            {isAr
              ? "بوابة دخول مالكي العيادات والأطباء وموظفي الاستقبال"
              : "Sign in for clinic owners, doctors, and reception staff"}
          </p>
        </div>

        {isIdleLogout && !error && (
          <div
            role="status"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-accent-border bg-accent-soft px-3.5 py-3 text-xs leading-relaxed text-ink"
          >
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-accent-ink" strokeWidth={1.6} />
            <span>
              {isAr
                ? "تم تسجيل خروجك تلقائياً بعد 5 دقائق من الخروج أو عدم النشاط حمايةً لأمان الحساب. يرجى تسجيل الدخول مجدداً."
                : "You were signed out automatically after 5 minutes of inactivity for your security. Please sign in again."}
            </span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-[var(--danger-text)]/30 bg-[var(--danger-bg)] px-3.5 py-3 text-xs leading-relaxed text-[var(--danger-text)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.6} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-ink-secondary">
              {isAr ? "اسم المستخدم أو البريد الإلكتروني" : "Username or email"}
            </span>
            <input
              type="text"
              dir="ltr"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-end text-sm text-ink focus:border-accent-border focus:bg-surface focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-ink-secondary">
                {isAr ? "كلمة المرور" : "Password"}
              </span>
              <Link
                href="/forgot-password"
                className="text-xs text-accent-ink hover:underline"
              >
                {isAr ? "نسيت كلمة المرور؟" : "Forgot password?"}
              </Link>
            </div>
            <input
              type="password"
              dir="ltr"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-end text-sm text-ink focus:border-accent-border focus:bg-surface focus:outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 inline-flex h-10 w-full items-center justify-center rounded-xl bg-accent px-4 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
          >
            {loading
              ? isAr
                ? "جاري التحقق..."
                : "Signing in..."
              : isAr
                ? "دخول"
                : "Sign in"}
          </button>
        </form>

        <p className="mt-6 border-t border-line pt-4 text-center text-xs text-ink-muted">
          {isAr
            ? "المرضى لا يحتاجون إلى إنشاء حساب؛ تُدار سجلاتهم مباشرة من العيادة."
            : "Patients do not need accounts; records are managed directly by the clinic."}
        </p>
      </div>
    </div>
  );
}
