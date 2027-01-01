"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, ShieldCheck, KeyRound, AlertCircle } from "lucide-react";
import { SuriixLogo } from "@/components/brand/suriix-logo";
import { PageHeader } from "@/components/ui/page-header";
import { useApp } from "@/providers/app-providers";

interface ClinicSettingsRecord {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string | null;
  specialtyAr: string;
  specialtyEn: string | null;
  addressAr: string | null;
  addressEn: string | null;
  phone: string | null;
  email: string | null;
  workingDaysAr: string | null;
  workingDaysEn: string | null;
  workingHours: string | null;
}

const PERMISSION_KEYS = [
  "appointments",
  "patients",
  "billing",
  "reports",
  "settings",
] as const;

export function SettingsView() {
  const { locale, dict } = useApp();
  const isAr = locale === "ar";

  const [clinicId, setClinicId] = useState<string>("");
  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [specialtyAr, setSpecialtyAr] = useState("");
  const [addressAr, setAddressAr] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [workingDaysAr, setWorkingDaysAr] = useState("");
  const [workingHours, setWorkingHours] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwLoading, setPwLoading] = useState(false);
  const [pwStatus, setPwStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/clinic/settings")
      .then(async (res) => {
        if (!res.ok) throw new Error(isAr ? "تعذّر تحميل بيانات العيادة." : "Unable to load clinic settings.");
        return (await res.json()) as { clinic: ClinicSettingsRecord };
      })
      .then(({ clinic }) => {
        if (!active || !clinic) return;
        setClinicId(clinic.id);
        setNameAr(clinic.nameAr || "");
        setNameEn(clinic.nameEn || "");
        setSpecialtyAr(clinic.specialtyAr || "");
        setAddressAr(clinic.addressAr || "");
        setPhone(clinic.phone || "");
        setEmail(clinic.email || "");
        setWorkingDaysAr(clinic.workingDaysAr || "");
        setWorkingHours(clinic.workingHours || "");
      })
      .catch((err) => {
        if (active) setSaveStatus({ type: "err", text: err instanceof Error ? err.message : "Error" });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAr]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaveStatus(null);
    setSaving(true);
    try {
      const res = await fetch("/api/clinic/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nameAr,
          nameEn: nameEn || null,
          specialtyAr,
          addressAr: addressAr || null,
          phone: phone || null,
          email: email || null,
          workingDaysAr: workingDaysAr || null,
          workingHours: workingHours || null,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      if (!res.ok) {
        setSaveStatus({
          type: "err",
          text:
            data.error === "FORBIDDEN"
              ? isAr
                ? "تعديل إعدادات العيادة متاح لمالك العيادة فقط."
                : "Only the clinic owner can update clinic settings."
              : data.message || (isAr ? "تعذّر حفظ الإعدادات." : "Failed to save settings."),
        });
        return;
      }
      setSaveStatus({
        type: "ok",
        text: isAr ? "تم حفظ إعدادات العيادة في قاعدة البيانات." : "Clinic settings saved.",
      });
    } catch {
      setSaveStatus({
        type: "err",
        text: isAr ? "تعذّر الاتصال بالخادم." : "Unable to reach the server.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPwStatus(null);
    if (newPassword.length < 8) {
      setPwStatus({
        type: "err",
        text: isAr
          ? "كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل."
          : "New password must be at least 8 characters.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwStatus({
        type: "err",
        text: isAr ? "كلمتا المرور غير متطابقتين." : "Passwords do not match.",
      });
      return;
    }
    setPwLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!res.ok) {
        setPwStatus({
          type: "err",
          text:
            data.error === "INVALID_PASSWORD"
              ? isAr
                ? "كلمة المرور الحالية غير صحيحة."
                : "Current password is incorrect."
              : data.message ||
                (isAr ? "تعذّر تغيير كلمة المرور." : "Failed to change password."),
        });
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwStatus({
        type: "ok",
        text: isAr
          ? "تم تغيير كلمة المرور بنجاح وإغلاق جميع الجلسات الأخرى."
          : "Password changed successfully and other sessions were revoked.",
      });
    } catch {
      setPwStatus({
        type: "err",
        text: isAr ? "تعذّر الاتصال بالخادم." : "Unable to reach the server.",
      });
    } finally {
      setPwLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={dict.settings.title}
        subtitle={dict.settings.subtitle}
      />

      {saveStatus && (
        <div
          role={saveStatus.type === "err" ? "alert" : "status"}
          className={
            saveStatus.type === "err"
              ? "flex items-center gap-2 rounded-xl border border-[var(--danger-text)]/30 bg-[var(--danger-bg)] px-4 py-2.5 text-xs text-[var(--danger-text)]"
              : "flex items-center justify-between gap-3 rounded-xl border border-accent-border bg-accent-soft/60 px-4 py-2.5 text-xs text-ink"
          }
        >
          <span className="flex items-center gap-2">
            {saveStatus.type === "err" ? (
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.6} />
            ) : (
              <Check className="h-4 w-4 shrink-0 text-accent-ink" strokeWidth={1.6} />
            )}
            <span>{saveStatus.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setSaveStatus(null)}
            className="font-medium text-accent-ink hover:underline"
          >
            {dict.topbar.markAllRead}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5 sm:p-6 xl:col-span-2"
        >
          <div className="flex flex-col gap-1 border-b border-line pb-4">
            <h2 className="text-base font-medium text-ink">
              {dict.settings.profileCardTitle}
            </h2>
            <p className="text-xs text-ink-muted">
              {loading
                ? isAr
                  ? "جاري تحميل بيانات العيادة..."
                  : "Loading clinic profile..."
                : dict.settings.profileCardSubtitle}
            </p>
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface-raised/50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-ink">{dict.settings.logoLabel}</span>
              <span className="text-[11px] text-ink-muted">{dict.settings.logoHint}</span>
            </div>
            <SuriixLogo />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                {dict.settings.fields.name}
              </span>
              <input
                type="text"
                required
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:bg-surface focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                {isAr ? "الاسم بالإنجليزية (اختياري)" : "Clinic name (English)"}
              </span>
              <input
                type="text"
                dir="ltr"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-end text-sm text-ink focus:border-accent-border focus:bg-surface focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-ink-secondary">
                {dict.settings.fields.specialty}
              </span>
              <input
                type="text"
                required
                value={specialtyAr}
                onChange={(e) => setSpecialtyAr(e.target.value)}
                className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:bg-surface focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-ink-secondary">
                {dict.settings.fields.address}
              </span>
              <input
                type="text"
                value={addressAr}
                onChange={(e) => setAddressAr(e.target.value)}
                className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:bg-surface focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                {dict.settings.fields.phone}
              </span>
              <input
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-end font-mono text-sm text-ink focus:border-accent-border focus:bg-surface focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                {dict.settings.fields.email}
              </span>
              <input
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-end font-mono text-sm text-ink focus:border-accent-border focus:bg-surface focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                {dict.settings.fields.workingDays}
              </span>
              <input
                type="text"
                value={workingDaysAr}
                onChange={(e) => setWorkingDaysAr(e.target.value)}
                className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:bg-surface focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                {dict.settings.fields.workingHours}
              </span>
              <input
                type="text"
                dir="ltr"
                value={workingHours}
                onChange={(e) => setWorkingHours(e.target.value)}
                className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-end font-mono text-sm text-ink focus:border-accent-border focus:bg-surface focus:outline-none"
              />
            </label>
          </div>

          <div className="flex items-center justify-end border-t border-line pt-4">
            <button
              type="submit"
              disabled={saving || loading}
              className="inline-flex h-10 items-center justify-center rounded-xl bg-accent px-5 text-xs font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
            >
              {saving
                ? isAr
                  ? "جاري الحفظ..."
                  : "Saving..."
                : dict.settings.saveButton}
            </button>
          </div>
        </form>

        <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col gap-1">
              <h2 className="text-base font-medium text-ink">
                {dict.settings.accessCardTitle}
              </h2>
              <p className="text-xs leading-relaxed text-ink-muted">
                {dict.settings.accessCardSubtitle}
              </p>
            </div>
            <ShieldCheck className="h-[18px] w-[18px] shrink-0 text-accent-ink" strokeWidth={1.5} />
          </div>

          <div className="flex flex-col gap-2.5">
            {PERMISSION_KEYS.map((perm) => (
              <div
                key={perm}
                className="flex items-center justify-between rounded-xl border border-line bg-surface-raised/50 px-3.5 py-2.5 text-sm text-ink"
              >
                <span>{dict.permissions[perm]}</span>
                <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
              </div>
            ))}
          </div>

          {clinicId && (
            <p className="mt-auto border-t border-line pt-3 font-mono text-[11px] text-ink-muted">
              <bdi dir="ltr">{clinicId}</bdi>
            </p>
          )}
        </section>
      </div>

      <form
        onSubmit={handleChangePassword}
        className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-2 border-b border-line pb-4">
          <div className="flex flex-col gap-1">
            <h2 className="text-base font-medium text-ink">
              {isAr ? "تغيير كلمة المرور" : "Change password"}
            </h2>
            <p className="text-xs text-ink-muted">
              {isAr
                ? "يمكن لمالك العيادة أو أي موظف تغيير كلمة مروره بأمان في أي وقت (تُغلق الجلسات الأخرى تلقائياً)."
                : "Clinic owners and staff can securely update their password anytime (other sessions are revoked)."}
            </p>
          </div>
          <KeyRound className="h-[18px] w-[18px] shrink-0 text-accent-ink" strokeWidth={1.5} />
        </div>

        {pwStatus && (
          <div
            role={pwStatus.type === "err" ? "alert" : "status"}
            className={
              pwStatus.type === "err"
                ? "flex items-center gap-2 rounded-xl border border-[var(--danger-text)]/30 bg-[var(--danger-bg)] px-3.5 py-2.5 text-xs text-[var(--danger-text)]"
                : "flex items-center gap-2 rounded-xl border border-accent-border bg-accent-soft px-3.5 py-2.5 text-xs text-ink"
            }
          >
            {pwStatus.type === "err" ? (
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.6} />
            ) : (
              <Check className="h-4 w-4 shrink-0 text-accent-ink" strokeWidth={1.6} />
            )}
            <span>{pwStatus.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-ink-secondary">
              {isAr ? "كلمة المرور الحالية" : "Current password"}
            </span>
            <input
              type="password"
              dir="ltr"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-end text-sm text-ink focus:border-accent-border focus:bg-surface focus:outline-none"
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
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-ink-secondary">
              {isAr ? "تأكيد كلمة المرور الجديدة" : "Confirm new password"}
            </span>
            <input
              type="password"
              dir="ltr"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-end text-sm text-ink focus:border-accent-border focus:bg-surface focus:outline-none"
            />
          </label>
        </div>

        <div className="flex justify-end border-t border-line pt-4">
          <button
            type="submit"
            disabled={pwLoading}
            className="inline-flex h-10 items-center justify-center rounded-xl bg-accent px-5 text-xs font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
          >
            {pwLoading
              ? isAr
                ? "جاري التحديث..."
                : "Updating..."
              : isAr
                ? "تحديث كلمة المرور"
                : "Update password"}
          </button>
        </div>
      </form>
    </div>
  );
}
