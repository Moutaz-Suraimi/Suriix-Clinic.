"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Check, CheckCircle2, AlertCircle, Languages, Moon, Sun } from "lucide-react";
import { SuriixLogo } from "@/components/brand/suriix-logo";
import { useApp } from "@/providers/app-providers";

type PlanCode = "basic" | "professional" | "enterprise";

const PLANS: Array<{
  code: PlanCode;
  nameAr: string;
  nameEn: string;
  priceMonthly: number;
  priceYearly: number;
  limitsAr: string;
  limitsEn: string;
  descAr: string;
  descEn: string;
}> = [
  {
    code: "basic",
    nameAr: "Basic — الأساسية",
    nameEn: "Basic",
    priceMonthly: 199,
    priceYearly: 1990,
    limitsAr: "حتى 2 طبيب · 3 موظفين · فرع واحد",
    limitsEn: "Up to 2 doctors · 3 staff · 1 branch",
    descAr: "للعيادات الصغيرة التي تحتاج تشغيلاً يومياً مبسطاً.",
    descEn: "For small clinics needing simple daily operations.",
  },
  {
    code: "professional",
    nameAr: "Professional — الاحترافية",
    nameEn: "Professional",
    priceMonthly: 449,
    priceYearly: 4490,
    limitsAr: "حتى 8 أطباء · 12 موظفاً · تقارير متقدمة",
    limitsEn: "Up to 8 doctors · 12 staff · advanced reports",
    descAr: "للعيادات المتوسطة ذات حجم المواعيد الأعلى.",
    descEn: "For growing clinics with higher appointment volume.",
  },
  {
    code: "enterprise",
    nameAr: "Enterprise — المؤسسات (قريباً)",
    nameEn: "Enterprise (Coming soon)",
    priceMonthly: 999,
    priceYearly: 9990,
    limitsAr: "حدود موسعة · ميزات الفروع المتعددة قيد التطوير",
    limitsEn: "Expanded limits · multi-branch features in development",
    descAr: "للمراكز الطبية الكبرى وفق احتياج مخصص (غير مفعّلة بالكامل بعد).",
    descEn: "For larger medical centers with tailored limits (not yet complete).",
  },
];

export function SubscribeView() {
  const { theme, locale, toggleTheme, toggleLocale } = useApp();
  const isAr = locale === "ar";

  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [requestedPlan, setRequestedPlan] = useState<PlanCode>("basic");
  const [clinicName, setClinicName] = useState("");
  const [facilityType, setFacilityType] = useState("clinic");
  const [specialty, setSpecialty] = useState("");
  const [facilitySize, setFacilitySize] = useState("small");
  const [doctorsCount, setDoctorsCount] = useState("2");
  const [staffCount, setStaffCount] = useState("2");
  const [branchesCount, setBranchesCount] = useState("1");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(false);
  const [state, setState] = useState<"idle" | "done" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setState("idle");
    setMessage(null);

    try {
      const response = await fetch("/api/subscription-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clinicName,
          facilityType,
          specialty,
          facilitySize,
          doctorsCount: Number(doctorsCount),
          staffCount: Number(staffCount),
          branchesCount: Number(branchesCount),
          contactName,
          phone,
          email,
          requestedPlan,
          notes: notes.trim() || undefined,
        }),
      });

      if (response.status === 503) {
        setState("error");
        setMessage(
          isAr
            ? "قاعدة البيانات غير متصلة حالياً (DATABASE_URL غير مضبوط). سيتم حفظ الطلبات فعلياً فور ربط PostgreSQL."
            : "PostgreSQL is not configured yet (DATABASE_URL missing). Requests will be saved once connected."
        );
        return;
      }

      if (!response.ok) {
        setState("error");
        setMessage(
          isAr
            ? "يرجى التحقق من جميع الحقول المطلوبة وإعادة المحاولة."
            : "Please check all required fields and try again."
        );
        return;
      }

      setState("done");
      setMessage(
        isAr
          ? "تم إرسال طلب الاشتراك بنجاح. سيقوم فريق Suriix بمراجعة الطلب والتواصل معكم."
          : "Subscription request submitted. The Suriix team will review and reach out."
      );
      setClinicName("");
      setSpecialty("");
      setContactName("");
      setPhone("");
      setEmail("");
      setNotes("");
    } catch {
      setState("error");
      setMessage(isAr ? "تعذّر الاتصال بالخادم." : "Unable to reach the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6">
      <header className="flex items-center justify-between gap-4">
        <Link href="/">
          <SuriixLogo />
        </Link>
        <div className="flex items-center gap-2">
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
            aria-label="Theme"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
          <Link
            href="/login"
            className="inline-flex h-9 items-center rounded-xl border border-line bg-surface px-3.5 text-xs font-medium text-ink hover:border-line-strong"
          >
            {isAr ? "دخول" : "Sign in"}
          </Link>
        </div>
      </header>

      <section className="flex flex-col gap-2 text-center">
        <h1 className="text-2xl font-medium text-ink sm:text-3xl">
          {isAr ? "طلب اشتراك في Suriix Clinic" : "Request a Suriix Clinic Subscription"}
        </h1>
        <p className="mx-auto max-w-2xl text-sm text-ink-secondary">
          {isAr
            ? "اختر الباقة المناسبة لعيادتك وأرسل بيانات التواصل. لا يتم خصم أي مبلغ إلكترونياً هنا؛ يتم التفعيل بعد المراجعة والتواصل المباشر."
            : "Choose the right plan for your clinic and submit your details. No online card payment is processed here; activation follows review."}
        </p>
      </section>

      <div className="flex justify-center">
        <div className="inline-flex rounded-xl border border-line bg-surface p-1">
          <button
            type="button"
            onClick={() => setBillingCycle("monthly")}
            className={
              billingCycle === "monthly"
                ? "rounded-lg bg-accent px-4 py-1.5 text-xs font-medium text-white"
                : "rounded-lg px-4 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
            }
          >
            {isAr ? "شهري" : "Monthly"}
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle("yearly")}
            className={
              billingCycle === "yearly"
                ? "rounded-lg bg-accent px-4 py-1.5 text-xs font-medium text-white"
                : "rounded-lg px-4 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
            }
          >
            {isAr ? "سنوي" : "Yearly"}
          </button>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {PLANS.map((plan) => {
          const active = requestedPlan === plan.code;
          const price = billingCycle === "monthly" ? plan.priceMonthly : plan.priceYearly;
          return (
            <button
              key={plan.code}
              type="button"
              onClick={() => setRequestedPlan(plan.code)}
              className={
                active
                  ? "flex flex-col gap-3 rounded-2xl border border-accent-border bg-accent-soft/60 p-5 text-start"
                  : "flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 text-start hover:border-line-strong"
              }
            >
              <div className="flex items-center justify-between">
                <span className="text-base font-medium text-ink">
                  {isAr ? plan.nameAr : plan.nameEn}
                </span>
                {active && (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-white">
                    <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  </span>
                )}
              </div>
              <p className="font-mono text-2xl font-medium text-ink tabular-nums">
                <bdi dir="ltr">SAR {price}</bdi>{" "}
                <span className="font-sans text-xs font-normal text-ink-muted">
                  / {billingCycle === "monthly" ? (isAr ? "شهر" : "mo") : isAr ? "سنة" : "yr"}
                </span>
              </p>
              <p className="text-xs leading-relaxed text-ink-secondary">
                {isAr ? plan.descAr : plan.descEn}
              </p>
              <span className="mt-auto border-t border-line pt-3 text-[11px] font-medium text-accent-ink">
                {isAr ? plan.limitsAr : plan.limitsEn}
              </span>
            </button>
          );
        })}
      </section>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5 sm:p-8"
      >
        <h2 className="text-base font-medium text-ink">
          {isAr ? "بيانات العيادة والتواصل" : "Clinic & contact details"}
        </h2>

        {message && (
          <div
            role={state === "error" ? "alert" : "status"}
            className={
              state === "error"
                ? "flex items-start gap-2.5 rounded-xl border border-[var(--danger-text)]/30 bg-[var(--danger-bg)] px-4 py-3 text-xs text-[var(--danger-text)]"
                : "flex items-start gap-2.5 rounded-xl border border-accent-border bg-accent-soft px-4 py-3 text-xs text-ink"
            }
          >
            {state === "error" ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.6} />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent-ink" strokeWidth={1.6} />
            )}
            <span>{message}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-ink-secondary">
              {isAr ? "اسم العيادة" : "Clinic name"}
            </span>
            <input
              type="text"
              required
              value={clinicName}
              onChange={(e) => setClinicName(e.target.value)}
              className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-ink-secondary">
              {isAr ? "نوع المنشأة" : "Facility type"}
            </span>
            <select
              value={facilityType}
              onChange={(e) => setFacilityType(e.target.value)}
              className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:outline-none"
            >
              <option value="clinic">{isAr ? "عيادة خاصة" : "Private clinic"}</option>
              <option value="poly_clinic">{isAr ? "مجمع عيادات" : "Polyclinic"}</option>
              <option value="medical_center">{isAr ? "مركز طبي" : "Medical center"}</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-ink-secondary">
              {isAr ? "التخصص" : "Specialty"}
            </span>
            <input
              type="text"
              required
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-ink-secondary">
              {isAr ? "حجم المنشأة" : "Facility size"}
            </span>
            <select
              value={facilitySize}
              onChange={(e) => setFacilitySize(e.target.value)}
              className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:outline-none"
            >
              <option value="small">{isAr ? "صغيرة (فرع واحد)" : "Small (single branch)"}</option>
              <option value="medium">{isAr ? "متوسطة" : "Medium"}</option>
              <option value="large">{isAr ? "كبيرة" : "Large"}</option>
            </select>
          </label>

          <div className="grid grid-cols-3 gap-3 sm:col-span-2">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                {isAr ? "عدد الأطباء" : "Doctors"}
              </span>
              <input
                type="number"
                min={1}
                max={500}
                required
                value={doctorsCount}
                onChange={(e) => setDoctorsCount(e.target.value)}
                className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 font-mono text-sm text-ink focus:border-accent-border focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                {isAr ? "عدد الموظفين" : "Staff"}
              </span>
              <input
                type="number"
                min={0}
                max={1000}
                required
                value={staffCount}
                onChange={(e) => setStaffCount(e.target.value)}
                className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 font-mono text-sm text-ink focus:border-accent-border focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                {isAr ? "عدد الفروع" : "Branches"}
              </span>
              <input
                type="number"
                min={1}
                max={200}
                required
                value={branchesCount}
                onChange={(e) => setBranchesCount(e.target.value)}
                className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 font-mono text-sm text-ink focus:border-accent-border focus:outline-none"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-ink-secondary">
              {isAr ? "اسم المسؤول" : "Contact name"}
            </span>
            <input
              type="text"
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-ink-secondary">
              {isAr ? "رقم الهاتف" : "Phone number"}
            </span>
            <input
              type="tel"
              dir="ltr"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-end font-mono text-sm text-ink focus:border-accent-border focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-xs font-medium text-ink-secondary">
              {isAr ? "البريد الإلكتروني" : "Email address"}
            </span>
            <input
              type="email"
              dir="ltr"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-end font-mono text-sm text-ink focus:border-accent-border focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-xs font-medium text-ink-secondary">
              {isAr ? "ملاحظات إضافية" : "Additional notes"}
            </span>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="rounded-xl border border-line bg-surface-raised/60 p-3 text-sm text-ink focus:border-accent-border focus:outline-none"
            />
          </label>
        </div>

        <div className="flex justify-end border-t border-line pt-4">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-10 items-center justify-center rounded-xl bg-accent px-6 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-60"
          >
            {loading
              ? isAr
                ? "جاري الإرسال..."
                : "Submitting..."
              : isAr
                ? "إرسال طلب الاشتراك"
                : "Submit request"}
          </button>
        </div>
      </form>
    </div>
  );
}
