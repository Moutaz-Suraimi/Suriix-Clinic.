"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";
import { SuriixLogo } from "@/components/brand/suriix-logo";
import { useApp } from "@/providers/app-providers";

export function ForgotPasswordView() {
  const { locale } = useApp();
  const isAr = locale === "ar";

  const [identifier, setIdentifier] = useState("");
  const [status, setStatus] = useState<"idle" | "done" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setStatus("idle");
    setMessage(null);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier }),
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
        setMessage(isAr ? "تحقق من البيانات المدخلة." : "Please check your input.");
        return;
      }

      setStatus("done");
      setMessage(
        isAr
          ? "إذا كان الحساب نشطاً فقد تم تسجيل طلب الاستعادة. سيتم إرسال الرابط تلقائياً عند ربط مزود البريد الإلكتروني."
          : "If a matching active account exists, a reset request has been logged. Links will be delivered once an email provider is configured."
      );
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
          {isAr ? "استعادة كلمة المرور" : "Reset password"}
        </h1>
        <p className="mt-1.5 text-sm text-ink-secondary">
          {isAr
            ? "أدخل اسم المستخدم أو البريد الإلكتروني المرتبط بحسابك"
            : "Enter the username or email linked to your account"}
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
              {isAr ? "اسم المستخدم أو البريد الإلكتروني" : "Username or email"}
            </span>
            <input
              type="text"
              dir="ltr"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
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
                ? "جاري الإرسال..."
                : "Submitting..."
              : isAr
                ? "إرسال طلب الاستعادة"
                : "Request reset"}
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
