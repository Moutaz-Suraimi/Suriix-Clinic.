import type { Metadata } from "next";
import Link from "next/link";
import { EmptyNotice } from "@/components/ui/empty-notice";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Platform Reports" };

export default function AdminReportsPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="التقارير والإحصائيات / Reports"
        subtitle="تقارير تشغيلية فعلية للعيادات والمستخدمين والاشتراكات"
        actions={
          <Link
            href="/admin"
            className="inline-flex h-9 items-center rounded-xl border border-line bg-surface px-4 text-xs font-medium text-ink hover:border-line-strong"
          >
            عرض الإحصائيات الحالية
          </Link>
        }
      />
      <EmptyNotice
        title="البيانات الفعلية متاحة في لوحة المعلومات"
        description="يتم تجميع مؤشرات نمو العيادات والمستخدمين وتوزيع الباقات مباشرةً من قاعدة Supabase. سيتم إضافة التصدير بفلتر التاريخ (CSV/PDF) عند توافر بيانات تشغيلية كافية."
      />
    </div>
  );
}
