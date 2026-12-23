"use client";

import Link from "next/link";
import {
  Users,
  FilePlus2,
  CalendarClock,
  ListOrdered,
  ArrowUpRight,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyNotice } from "@/components/ui/empty-notice";
import { useApp } from "@/providers/app-providers";

export function DoctorDashboardView() {
  const { locale } = useApp();
  const isAr = locale === "ar";

  const cards = [
    {
      href: "/patients",
      icon: Users,
      title: isAr ? "قائمة المرضى والملفات الطبية" : "Patients & medical files",
      desc: isAr
        ? "الوصول إلى ملفات المرضى، الزيارات السابقة، والملاحظات الطبية."
        : "Access patient records, prior visits, and clinical notes.",
    },
    {
      href: "/prescriptions",
      icon: FilePlus2,
      title: isAr ? "الوصفات الطبية الإلكترونية" : "Electronic prescriptions",
      desc: isAr
        ? "إنشاء الوصفات الطبية واعتمادها وطباعتها ومشاركتها بأمان."
        : "Create, approve, print, and safely share electronic prescriptions.",
    },
    {
      href: "/appointments",
      icon: CalendarClock,
      title: isAr ? "مواعيدي" : "My appointments",
      desc: isAr
        ? "متابعة جدول المواعيد اليومي والزيارات القادمة."
        : "Review today's appointment schedule and follow-ups.",
    },
    {
      href: "/queue",
      icon: ListOrdered,
      title: isAr ? "استدعاء المرضى من الطابور" : "Call patients from queue",
      desc: isAr
        ? "استدعاء المريض التالي ومتابعة قائمة الانتظار الخاصة بك."
        : "Call the next patient and monitor your waiting room queue.",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={isAr ? "لوحة الطبيب" : "Doctor Dashboard"}
        subtitle={
          isAr
            ? "مساحة العمل السريرية المخصصة للأطباء لمتابعة المرضى والوصفات والمواعيد"
            : "Clinical workspace focused on patients, prescriptions, appointments, and queue calling"
        }
      />

      <EmptyNotice
        title={isAr ? "صلاحيات طبية مركزة" : "Clinical access scope"}
        description={
          isAr
            ? "لا تتضمن لوحة الطبيب إدارة الاشتراكات أو حسابات الموظفين افتراضياً."
            : "Subscription billing and staff account management are excluded from doctor accounts by default."
        }
      />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
