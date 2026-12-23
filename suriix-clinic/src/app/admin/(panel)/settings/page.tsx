import type { Metadata } from "next";
import { EmptyNotice } from "@/components/ui/empty-notice";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Platform Settings" };

export default function AdminSettingsPage() {
  const webhookConfigured = Boolean(
    process.env.SURIIX_CLINIC_WEBHOOK_SECRET?.trim() ||
      process.env.SURIIX_WEBHOOK_SECRET?.trim()
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="إعدادات المنصة / Platform Settings"
        subtitle="حالة الإعدادات التشغيلية لـ Suriix Clinic (دون عرض أي أسرار)"
      />
      <EmptyNotice
        title="فصل المسؤوليات مع Suriix.com"
        description="تُسعَّر الباقات وتُدار المدفوعات التجارية في Suriix.com فقط. تُدار هذه الإعدادات عبر متغيرات البيئة الآمنة على الخادم."
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-5 text-sm">
          <span className="text-xs text-ink-muted">Supabase / PostgreSQL</span>
          <p className="mt-1 font-medium text-ink">
            {process.env.DATABASE_URL ? "Configured (DATABASE_URL present)" : "Not configured"}
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5 text-sm">
          <span className="text-xs text-ink-muted">Suriix.com Webhook Secret</span>
          <p className="mt-1 font-medium text-ink">
            {webhookConfigured ? "Configured" : "Not configured"}
          </p>
        </div>
      </div>
    </div>
  );
}
