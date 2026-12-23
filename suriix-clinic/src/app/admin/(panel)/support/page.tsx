import type { Metadata } from "next";
import { EmptyNotice } from "@/components/ui/empty-notice";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Support Tickets" };

export default function AdminSupportPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="الدعم الفني / Support Tickets"
        subtitle="نظام تذاكر الدعم الخاص بعيادات Suriix Clinic"
      />
      <EmptyNotice
        title="بانتظار مراجعة Migration جدول التذاكر"
        description="لا توجد تذاكر حالياً ولم يتم إنشاء جدول SupportTicket بعد حفاظاً على قاعدة البيانات. بعد مراجعة واعتماد Migration جديد سيتم تفعيل التذاكر والردود وسجل المحادثة بالكامل."
      />
    </div>
  );
}
