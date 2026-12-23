"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";
import { SuriixLogo } from "@/components/brand/suriix-logo";
import { useApp } from "@/providers/app-providers";

export function ResetPasswordView() {
  const { locale } = useApp();
  const isAr = locale === "ar";
  const searchParams = useSearchParams();

  const [token, setToken] = useState(searchParams.get("token") ?? "");
  const [newPassword, setNewPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "done" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setStatus("idle");
    setMessage(null);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });

      if (response.status === 503) {
        setStatus("error");
        setMessage(
          isAr
            ? "قاعدة البيانات غير متصلة حالياً (DATABASE_URL غير مضبوط)."
            : "PostgreSQL is not configured yet (DATABASE_URL missing)."
        );
        return;
      }

      if (!response.ok) {
        setStatus("error");
        setMessage(
          isAr
            ? "الرمز غير صالح أو منتهي الصلاحية، أو كلمة المرور أقل من 8 أحرف."
            : "Invalid/expired token, or password is shorter than 8 characters."
        );
        return;
      }

      setStatus("done");
      setMessage(
        isAr
          ? "تم تحديث كلمة المرور وإلغاء جميع الجلسات السابقة بنجاح."
          : "Password updated and all previous sessions revoked."
      );
      setNewPassword("");
    } catch {
      setStatus("error");
      setMessage(isAr ? "تعذّر الاتصال بالخادم." : "Unable to reach the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="mb-6 w-full max-w-md">
        <Link href="/login">
          <SuriixLogo />
        </Link>
      </div>

      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <h1 className="text-xl font-medium text-ink">
          {isAr ? "تعيين كلمة مرور جديدة" : "Set new password"}
        </h1>
        <p className="mt-1.5 text-sm text-ink-secondary">
          {isAr
            ? "أدخل رمز الاستعادة وكلمة المرور الجديدة (8 أحرف على الأقل)"
            : "Enter your reset token and new password (minimum 8 characters)"}
        </p>

        {message && (
          <div
            role={status === "error" ? "alert" : "status"}
            className={
              status === "error"
                ? "mt-5 flex items-start gap-2.5 rounded-xl border border-[var(--danger-text)]/30 bg-[var(--danger-bg)] px-3.5 py-3 text-xs text-[var(--danger-text)]"
                : "mt-5 flex items-start gap-2.5 rounded-xl border border-accent-border bg-accent-soft px-3.5 py-3 text-xs text-ink"
            }
          >
            {status === "error" ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.6} />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent-ink" strokeWidth={1.6} />
            )}
            <span>{message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-ink-secondary">
              {isAr ? "رمز الاستعادة" : "Reset token"}
            </span>
            <input
              type="text"
              dir="ltr"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-end font-mono text-sm text-ink focus:border-accent-border focus:bg-surface focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-ink-secondary">
              {isAr ? "كلمة المرور الجديدة" : "New password"}
            </span>
            <input
              type="password"
              dir="ltr"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-end text-sm text-ink focus:border-accent-border focus:bg-surface focus:outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-accent px-4 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
          >
            {loading
              ? isAr
                ? "جاري التحديث..."
                : "Updating..."
              : isAr
                ? "حفظ كلمة المرور"
                : "Save password"}
          </button>
        </form>

        <Link
          href="/login"
          className="mt-5 inline-flex items-center gap-1.5 text-xs text-ink-secondary hover:text-ink"
        >
          <ArrowLeft className="icon-directional h-3.5 w-3.5" strokeWidth={1.6} />
          <span>{isAr ? "العودة لتسجيل الدخول" : "Back to sign in"}</span>
        </Link>
      </div>
    </div>
  );
}
