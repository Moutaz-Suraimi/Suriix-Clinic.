"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, AlertCircle, Languages, Moon, Sun, Clock } from "lucide-react";
import { SuriixLogo } from "@/components/brand/suriix-logo";
import { useApp } from "@/providers/app-providers";

function useIdleReason(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).get("reason") === "idle",
    () => false
  );
}

export function AdminLoginView() {
  const router = useRouter();
  const { theme, locale, toggleTheme, toggleLocale } = useApp();
  const isAr = locale === "ar";
  const isIdleLogout = useIdleReason();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, portal: "admin" }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };

      if (!response.ok) {
        if (data.error === "DATABASE_NOT_CONFIGURED") {
          setError(
            isAr
              ? "قاعدة البيانات غير متصلة حالياً (DATABASE_URL غير مضبوط)."
              : "Database is not configured."
          );
        } else if (response.status >= 500 || response.status === 404) {
          setError(
            isAr
              ? `خطأ في الخادم (${response.status}): ${data.message || "تحقق من اتصال قاعدة البيانات وإعدادات Vercel."}`
              : `Server error (${response.status}): ${data.message || "Check database connection and Vercel logs."}`
          );
        } else {
          setError(
            isAr
              ? "بيانات الدخول غير صحيحة."
              : "Invalid credentials."
          );
        }
        return;
      }

      try {
        window.localStorage.setItem("suriix-last-active-at", String(Date.now()));
      } catch {
        // Ignore storage errors
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError(
        isAr
          ? "تعذّر الاتصال بالخادم."
          : "Unable to reach the server."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="mb-6 flex w-full max-w-sm items-center justify-between">
        <SuriixLogo />
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleLocale}
            className="flex h-9 items-center gap-1 rounded-xl border border-line bg-surface px-2.5 text-xs text-ink-secondary hover:text-ink"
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

      <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <div className="mb-6 flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-accent-ink">
            <ShieldCheck className="h-4 w-4" strokeWidth={1.6} />
            <span className="text-xs font-medium">
              {isAr ? "بوابة الإدارة الداخلية" : "Internal Management Portal"}
            </span>
          </div>
          <h1 className="text-xl font-medium text-ink">
            {isAr ? "دخول الإدارة" : "Admin Sign-In"}
          </h1>
          <p className="text-xs text-ink-muted">
            {isAr
              ? "مخصص لفريق إدارة Suriix Clinic فقط."
              : "Authorized Suriix Clinic administrators only."}
          </p>
        </div>

        {isIdleLogout && !error && (
          <div
            role="status"
            className="mb-4 flex items-start gap-2 rounded-xl border border-accent-border bg-accent-soft px-3 py-2.5 text-xs leading-relaxed text-ink"
          >
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-accent-ink" strokeWidth={1.6} />
            <span>
              {isAr
                ? "تم إغلاق جلسة الإدارة تلقائياً بعد 5 دقائق من الخروج أو عدم النشاط. يرجى تسجيل الدخول مجدداً."
                : "Your admin session expired after 5 minutes of inactivity. Please sign in again."}
            </span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-xl border border-[var(--danger-text)]/30 bg-[var(--danger-bg)] px-3 py-2.5 text-xs text-[var(--danger-text)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.6} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-ink-secondary">
              {isAr ? "اسم المستخدم" : "Username"}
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
            <span className="text-xs font-medium text-ink-secondary">
              {isAr ? "كلمة المرور" : "Password"}
            </span>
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
            className="mt-1 inline-flex h-10 w-full items-center justify-center rounded-xl bg-accent px-4 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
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
      </div>
    </div>
  );
}
