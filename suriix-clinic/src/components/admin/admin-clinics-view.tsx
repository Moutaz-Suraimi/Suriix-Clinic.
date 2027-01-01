"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Plus, X, AlertCircle, CheckCircle2, Ban, Power, Search, KeyRound, Copy } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge, type BadgeTone } from "@/components/ui/status-badge";
import { useApp } from "@/providers/app-providers";

interface ClinicRow {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string | null;
  specialtyAr: string;
  phone: string | null;
  email: string | null;
  status: "ACTIVE" | "SUSPENDED" | "TRIAL" | "PENDING";
  createdAt: string;
  owner: { id: string; fullName: string; username: string; email: string | null } | null;
  counts: { doctors: number; staff: number; totalActiveUsers: number };
  subscription: {
    id: string;
    status: string;
    paymentStatus: string;
    billingCycle: string;
    priceSnapshot: number;
    currency: string;
    startsAt: string;
    endsAt: string;
    externalSubscriptionId: string | null;
    plan: {
      code: string;
      nameAr: string;
      nameEn: string;
      maxDoctors: number;
      maxStaff: number;
      maxUsers: number;
    };
  } | null;
}

interface IssuedCredentials {
  clinicName: string;
  username: string;
  email: string | null;
  temporaryPassword: string;
  activationUrl: string;
  loginUrl: string;
  expiresAt: string;
}

const statusTone: Record<ClinicRow["status"], BadgeTone> = {
  ACTIVE: "positive",
  TRIAL: "info",
  PENDING: "warning",
  SUSPENDED: "danger",
};

export function AdminClinicsView() {
  const { locale } = useApp();
  const isAr = locale === "ar";

  const [clinics, setClinics] = useState<ClinicRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [nameAr, setNameAr] = useState("");
  const [slug, setSlug] = useState("");
  const [specialtyAr, setSpecialtyAr] = useState("");
  const [phone, setPhone] = useState("");
  const [planCode, setPlanCode] = useState<"basic" | "professional" | "enterprise">("basic");
  const [ownerFullName, setOwnerFullName] = useState("");
  const [ownerUsername, setOwnerUsername] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [suspendTarget, setSuspendTarget] = useState<ClinicRow | null>(null);
  const [suspendReason, setSuspendReason] = useState("");
  const [issuingId, setIssuingId] = useState<string | null>(null);
  const [issuedCreds, setIssuedCreds] = useState<IssuedCredentials | null>(null);

  async function handleIssueCredentials(clinic: ClinicRow) {
    if (!clinic.owner) return;
    setIssuingId(clinic.owner.id);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/users/${clinic.owner.id}/issue-credentials`, {
        method: "POST",
      });
      const data = (await res.json().catch(() => ({}))) as {
        user?: { username: string; email: string | null };
        temporaryPassword?: string;
        activationUrl?: string;
        loginUrl?: string;
        expiresAt?: string;
        message?: string;
      };
      if (!res.ok || !data.temporaryPassword || !data.user) {
        setBanner({
          type: "err",
          text: data.message || (isAr ? "تعذّر إصدار بيانات الدخول." : "Failed to issue credentials."),
        });
        return;
      }
      setIssuedCreds({
        clinicName: clinic.nameAr,
        username: data.user.username,
        email: data.user.email,
        temporaryPassword: data.temporaryPassword,
        activationUrl: data.activationUrl || "",
        loginUrl: data.loginUrl || "",
        expiresAt: data.expiresAt || "",
      });
    } finally {
      setIssuingId(null);
    }
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setBanner({
        type: "ok",
        text: isAr ? "تم النسخ إلى الحافظة." : "Copied to clipboard.",
      });
    } catch {
      // Ignore clipboard errors
    }
  }

  async function refreshClinics() {
    const res = await fetch("/api/admin/clinics");
    if (res.ok) {
      const data = (await res.json()) as { clinics: ClinicRow[] };
      setClinics(data.clinics);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/clinics")
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data: { clinics: ClinicRow[] }) => {
        if (!active) return;
        setClinics(data.clinics);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setBanner({ type: "err", text: isAr ? "تعذّر تحميل العيادات." : "Failed to load clinics." });
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAr]);

  async function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/clinics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nameAr,
          slug: slug.trim().toLowerCase() || undefined,
          specialtyAr,
          phone: phone.trim() || undefined,
          planCode,
          ownerFullName,
          ownerUsername,
          ownerPassword,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        clinic?: { slug?: string };
      };
      if (!res.ok) {
        setBanner({ type: "err", text: data.message || (isAr ? "تعذّر إنشاء العيادة." : "Failed to create clinic.") });
        return;
      }
      setBanner({
        type: "ok",
        text: isAr
          ? `تم إنشاء العيادة (${data.clinic?.slug ?? ""}) وحساب المالك (${ownerUsername}). يمكنك الدخول الآن من /login.`
          : `Clinic (${data.clinic?.slug ?? ""}) and owner account (${ownerUsername}) created. Sign in at /login.`,
      });
      setShowCreate(false);
      setNameAr("");
      setSlug("");
      setSpecialtyAr("");
      setPhone("");
      setOwnerFullName("");
      setOwnerUsername("");
      setOwnerPassword("");
      await refreshClinics();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleActivate(clinic: ClinicRow) {
    const res = await fetch(`/api/admin/clinics/${clinic.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "activate" }),
    });
    if (res.ok) {
      setBanner({ type: "ok", text: isAr ? "تم تفعيل العيادة." : "Clinic activated." });
      await refreshClinics();
    }
  }

  async function handleSuspendSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!suspendTarget) return;
    const res = await fetch(`/api/admin/clinics/${suspendTarget.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "suspend", reason: suspendReason }),
    });
    if (!res.ok) {
      setBanner({ type: "err", text: isAr ? "يرجى إدخال سبب واضح للتعليق." : "A suspension reason is required." });
      return;
    }
    setBanner({
      type: "ok",
      text: isAr
        ? "تم تعليق العيادة وإبطال جميع جلساتها النشطة."
        : "Clinic suspended and active sessions revoked.",
    });
    setSuspendReason("");
    setSuspendTarget(null);
    await refreshClinics();
  }

  const filtered = clinics.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.nameAr.toLowerCase().includes(q) ||
      (c.nameEn ?? "").toLowerCase().includes(q) ||
      c.slug.toLowerCase().includes(q) ||
      c.specialtyAr.toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={isAr ? "إدارة العيادات" : "Clinics Management"}
        subtitle={
          isAr
            ? "إنشاء العيادات وحسابات مالكيها وتفعيل أو تعليق الحسابات (دون أي وصول للسجلات الطبية)"
            : "Provision clinics & owners, activate or suspend accounts (zero medical record access)"
        }
        actions={
          <button
            type="button"
            onClick={() => setShowCreate((prev) => !prev)}
            className="inline-flex h-9 items-center gap-2 rounded-xl bg-accent px-4 text-xs font-medium text-white hover:bg-accent-hover"
          >
            {showCreate ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span>{isAr ? "إنشاء عيادة ومالك" : "Create clinic"}</span>
          </button>
        }
      />

      {banner && (
        <div
          role={banner.type === "err" ? "alert" : "status"}
          className={
            banner.type === "err"
              ? "flex items-center gap-2 rounded-xl border border-[var(--danger-text)]/30 bg-[var(--danger-bg)] px-4 py-3 text-xs text-[var(--danger-text)]"
              : "flex items-center gap-2 rounded-xl border border-accent-border bg-accent-soft px-4 py-3 text-xs text-ink"
          }
        >
          {banner.type === "err" ? <AlertCircle className="h-4 w-4 shrink-0" /> : <CheckCircle2 className="h-4 w-4 shrink-0 text-accent-ink" />}
          <span>{banner.text}</span>
        </div>
      )}

      {showCreate && (
        <form onSubmit={handleCreate} className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-base font-medium text-ink">
            {isAr ? "إنشاء عيادة جديدة مع حساب المالك" : "Create new clinic & owner account"}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <input required placeholder={isAr ? "اسم العيادة (عربي)" : "Clinic name (Arabic)"} value={nameAr} onChange={(e) => setNameAr(e.target.value)} className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink" />
            <input
              dir="ltr"
              placeholder={isAr ? "slug (اختياري — يُنشأ تلقائياً)" : "slug (optional — auto-generated)"}
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-end font-mono text-sm text-ink"
            />
            <input required placeholder={isAr ? "التخصص" : "Specialty"} value={specialtyAr} onChange={(e) => setSpecialtyAr(e.target.value)} className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink" />
            <input placeholder={isAr ? "رقم الهاتف (اختياري)" : "Phone (optional)"} dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-end font-mono text-sm text-ink" />
            <select value={planCode} onChange={(e) => setPlanCode(e.target.value as "basic" | "professional" | "enterprise")} className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink">
              <option value="basic">Basic — الأساسية</option>
              <option value="professional">Professional — الاحترافية</option>
              <option value="enterprise">Enterprise — المؤسسات</option>
            </select>
            <input required placeholder={isAr ? "اسم مالك العيادة" : "Owner full name"} value={ownerFullName} onChange={(e) => setOwnerFullName(e.target.value)} className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink" />
            <input required dir="ltr" placeholder={isAr ? "اسم مستخدم المالك" : "Owner username"} value={ownerUsername} onChange={(e) => setOwnerUsername(e.target.value)} className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-end font-mono text-sm text-ink" />
            <input required type="password" dir="ltr" minLength={8} placeholder={isAr ? "كلمة مرور المالك (8+ أحرف)" : "Owner password (8+ chars)"} value={ownerPassword} onChange={(e) => setOwnerPassword(e.target.value)} className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-end text-sm text-ink" />
          </div>
          <div className="flex justify-end border-t border-line pt-4">
            <button type="submit" disabled={submitting} className="h-10 rounded-xl bg-accent px-5 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-60">
              {submitting ? (isAr ? "جاري الإنشاء..." : "Creating...") : isAr ? "إنشاء العيادة" : "Create clinic"}
            </button>
          </div>
        </form>
      )}

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={isAr ? "بحث باسم العيادة أو slug" : "Search by clinic name or slug"}
          className="h-9 w-full rounded-xl border border-line bg-surface ps-9 pe-3 text-sm text-ink"
        />
      </div>

      <section className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-raised/60 text-xs font-medium text-ink-secondary">
                <th className="px-4 py-3 text-start">{isAr ? "العيادة" : "Clinic"}</th>
                <th className="px-4 py-3 text-start">{isAr ? "المالك" : "Owner"}</th>
                <th className="px-4 py-3 text-start">{isAr ? "الباقة" : "Plan"}</th>
                <th className="px-4 py-3 text-start">{isAr ? "الفريق" : "Team"}</th>
                <th className="px-4 py-3 text-start">{isAr ? "الحالة" : "Status"}</th>
                <th className="px-4 py-3 text-end">{isAr ? "إجراءات" : "Actions"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-xs text-ink-muted">{isAr ? "جاري التحميل..." : "Loading..."}</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-xs text-ink-muted">{isAr ? "لا توجد عيادات مسجلة بعد." : "No clinics yet."}</td></tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-surface-raised/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{c.nameAr}</p>
                      <p className="font-mono text-[11px] text-ink-muted"><bdi dir="ltr">{c.slug}</bdi> · {c.specialtyAr}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-secondary">
                      {c.owner ? (
                        <div className="flex flex-col gap-0.5 leading-tight">
                          <span className="font-medium text-ink">{c.owner.fullName}</span>
                          <span className="font-mono text-[11px] text-ink-muted">
                            <bdi dir="ltr">{c.owner.username}</bdi>
                          </span>
                          {c.owner.email && (
                            <span className="font-mono text-[11px] text-ink-muted">
                              <bdi dir="ltr">{c.owner.email}</bdi>
                            </span>
                          )}
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink">
                      {c.subscription ? (
                        <div className="flex flex-col gap-0.5 leading-tight">
                          <span className="font-medium">
                            {isAr ? c.subscription.plan.nameAr : c.subscription.plan.nameEn}
                          </span>
                          <span className="font-mono text-[11px] text-ink-muted">
                            <bdi dir="ltr">
                              {c.subscription.priceSnapshot} {c.subscription.currency}
                            </bdi>{" "}
                            · {c.subscription.billingCycle} · {c.subscription.paymentStatus}
                          </span>
                          <span className="font-mono text-[10px] text-ink-muted">
                            {c.subscription.startsAt.slice(0, 10)} → {c.subscription.endsAt.slice(0, 10)}
                          </span>
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-ink-secondary tabular-nums">
                      {c.counts.doctors}D / {c.counts.staff}S
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge label={c.status} tone={statusTone[c.status]} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        {c.owner && (
                          <button
                            type="button"
                            disabled={issuingId === c.owner.id}
                            onClick={() => void handleIssueCredentials(c)}
                            title={isAr ? "توليد كلمة مرور مؤقتة ورابط تفعيل" : "Issue temporary password"}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-accent-border bg-accent-soft px-2.5 text-xs font-medium text-accent-ink hover:bg-accent hover:text-white disabled:opacity-50"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            <span>{isAr ? "بيانات الدخول" : "Credentials"}</span>
                          </button>
                        )}
                        {c.status === "SUSPENDED" ? (
                          <button type="button" onClick={() => handleActivate(c)} className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface-raised px-2.5 text-xs text-[var(--positive-text)]">
                            <Power className="h-3.5 w-3.5" />
                            <span>{isAr ? "تفعيل" : "Activate"}</span>
                          </button>
                        ) : (
                          <button type="button" onClick={() => setSuspendTarget(c)} className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface-raised px-2.5 text-xs text-[var(--danger-text)]">
                            <Ban className="h-3.5 w-3.5" />
                            <span>{isAr ? "تعليق" : "Suspend"}</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {issuedCreds && (
        <section className="flex flex-col gap-3 rounded-2xl border border-accent-border bg-surface p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-medium text-ink">
                {isAr
                  ? `بيانات دخول المالك — ${issuedCreds.clinicName}`
                  : `Owner Credentials — ${issuedCreds.clinicName}`}
              </h3>
              <p className="mt-1 text-xs text-ink-muted">
                {isAr
                  ? "تظهر كلمة المرور المؤقتة مرة واحدة فقط لأسباب أمنية ولا تُخزَّن كنص واضح. يستطيع المالك تغييرها من داخل /settings."
                  : "Shown ONCE for security (only the hash is stored). The owner can change it anytime in /settings."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIssuedCreds(null)}
              className="rounded-lg p-1 text-ink-muted hover:text-ink"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-raised/50 px-3.5 py-2.5">
              <div className="min-w-0">
                <span className="text-ink-muted">{isAr ? "اسم المستخدم" : "Username"}</span>
                <p className="font-mono text-sm font-medium text-ink">
                  <bdi dir="ltr">{issuedCreds.username}</bdi>
                </p>
              </div>
              <button type="button" onClick={() => void copyText(issuedCreds.username)} className="rounded-lg border border-line p-1.5 text-ink-secondary hover:text-ink">
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-raised/50 px-3.5 py-2.5">
              <div className="min-w-0">
                <span className="text-ink-muted">{isAr ? "كلمة المرور المؤقتة" : "Temporary password"}</span>
                <p className="font-mono text-sm font-medium text-accent-ink">
                  <bdi dir="ltr">{issuedCreds.temporaryPassword}</bdi>
                </p>
              </div>
              <button type="button" onClick={() => void copyText(issuedCreds.temporaryPassword)} className="rounded-lg border border-line p-1.5 text-ink-secondary hover:text-ink">
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {issuedCreds.activationUrl && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-raised/50 px-3.5 py-2.5 text-xs">
              <div className="min-w-0">
                <span className="text-ink-muted">
                  {isAr ? "رابط تعيين كلمة المرور (صالح 48 ساعة)" : "Set-password link (48h)"}
                </span>
                <p className="truncate font-mono text-[11px] text-ink">
                  <bdi dir="ltr">{issuedCreds.activationUrl}</bdi>
                </p>
              </div>
              <button type="button" onClick={() => void copyText(issuedCreds.activationUrl)} className="shrink-0 rounded-lg border border-line p-1.5 text-ink-secondary hover:text-ink">
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                void copyText(
                  `${isAr ? "رابط الدخول" : "Login"}: ${issuedCreds.loginUrl}\n${isAr ? "اسم المستخدم" : "Username"}: ${issuedCreds.username}\n${issuedCreds.email ? `${isAr ? "البريد" : "Email"}: ${issuedCreds.email}\n` : ""}${isAr ? "كلمة المرور المؤقتة" : "Temporary password"}: ${issuedCreds.temporaryPassword}\n${isAr ? "رابط التفعيل المباشر" : "Activation link"}: ${issuedCreds.activationUrl}`
                )
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-medium text-white hover:bg-accent-hover"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>{isAr ? "نسخ جميع بيانات الدخول" : "Copy all credentials"}</span>
            </button>
          </div>
        </section>
      )}

      {suspendTarget && (
        <form onSubmit={handleSuspendSubmit} className="flex flex-col gap-3 rounded-2xl border border-[var(--danger-text)]/30 bg-surface p-5 sm:flex-row sm:items-end">
          <div className="flex-1">
            <span className="text-xs font-medium text-ink">
              {isAr ? "سبب تعليق العيادة:" : "Suspension reason for"} {suspendTarget.nameAr}
            </span>
            <input required minLength={3} value={suspendReason} onChange={(e) => setSuspendReason(e.target.value)} className="mt-2 h-9 w-full rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink" />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setSuspendTarget(null)} className="h-9 rounded-xl border border-line px-4 text-xs text-ink-secondary">{isAr ? "إلغاء" : "Cancel"}</button>
            <button type="submit" className="h-9 rounded-xl bg-[var(--danger-text)] px-4 text-xs font-medium text-white">{isAr ? "تأكيد التعليق" : "Suspend"}</button>
          </div>
        </form>
      )}
    </div>
  );
}
