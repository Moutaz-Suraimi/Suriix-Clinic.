"use client";

import Link from "next/link";
import {
  UserPlus,
  Users,
  CalendarClock,
  ListOrdered,
  ReceiptText,
  KeyRound,
  ArrowUpRight,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyNotice } from "@/components/ui/empty-notice";
import { useApp } from "@/providers/app-providers";

export function ReceptionDashboardView() {
  const { locale } = useApp();
  const isAr = locale === "ar";

  const cards = [
    {
      href: "/patients",
      icon: UserPlus,
      title: isAr ? "تسجيل مريض جديد وإدارة المرضى" : "Register & manage patients",
      desc: isAr
        ? "إضافة وتحديث البيانات الأساسية للمرضى دون الوصول للسجلات الطبية."
        : "Add and update basic patient details without accessing clinical notes.",
    },
    {
      href: "/appointments",
      icon: CalendarClock,
      title: isAr ? "إدارة المواعيد وحجز موعد" : "Appointments & booking",
      desc: isAr
        ? "حجز مواعيد جديدة، تعديل الموعد أو إلغاؤه ومتابعة جدول اليوم."
        : "Book, update, or cancel appointments and review today's schedule.",
    },
    {
      href: "/queue",
      icon: ListOrdered,
      title: isAr ? "طابور الانتظار والاستقبال الذكي" : "Waiting queue & check-in",
      desc: isAr
        ? "تسجيل وصول المريض، إصدار تذاكر QR، ومتابعة حالة الدور."
        : "Check in patients, issue QR tickets, and monitor turn status.",
    },
    {
      href: "/billing",
      icon: ReceiptText,
      title: isAr ? "الفواتير والمدفوعات" : "Invoices & payments",
      desc: isAr
        ? "إصدار الفواتير وتسجيل الدفعات وفق الصلاحيات الممنوحة لك."
        : "Issue invoices and record payments according to your permissions.",
    },
    {
      href: "/patients",
      icon: Users,
      title: isAr ? "قائمة المرضى" : "Patients directory",
      desc: isAr
        ? "البحث السريع في ملفات المرضى بالرمز أو الاسم."
        : "Quickly search patient records by code or name.",
    },
    {
      href: "/forgot-password",
      icon: KeyRound,
      title: isAr ? "تغيير كلمة المرور" : "Change password",
      desc: isAr
        ? "إدارة أمان حسابك الشخصي في أي وقت."
        : "Manage your personal account password securely.",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={isAr ? "لوحة الاستقبال" : "Reception Dashboard"}
        subtitle={
          isAr
            ? "واجهة مبسطة لموظف الاستقبال لإدارة المرضى والمواعيد وطابور الانتظار"
            : "Streamlined front-desk workspace for patients, appointments, and queue management"
        }
      />

      <EmptyNotice
        title={isAr ? "صلاحيات مخصصة للاستقبال" : "Front-desk access scope"}
        description={
          isAr
            ? "لا تعرض هذه اللوحة التشخيصات أو الوصفات الطبية أو إعدادات العيادة لحماية خصوصية المرضى."
            : "Diagnoses, prescriptions, and clinic settings are hidden from reception accounts by default."
        }
      />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              href={card.href}
              className="group flex flex-col justify-between gap-4 rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-accent-border"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-accent-border bg-accent-soft text-accent-ink">
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.5} />
                </span>
                <ArrowUpRight
                  className="icon-directional h-4 w-4 text-ink-muted transition-colors group-hover:text-accent-ink"
                  strokeWidth={1.6}
                />
              </div>
              <div className="flex flex-col gap-1">
                <h2 className="text-base font-medium text-ink">{card.title}</h2>
                <p className="text-xs leading-relaxed text-ink-secondary">{card.desc}</p>
              </div>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
