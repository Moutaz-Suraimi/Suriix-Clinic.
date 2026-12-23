"use client";

import { useEffect, useState } from "react";
import { RefreshCw, AlertCircle, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { useApp } from "@/providers/app-providers";

interface SystemData {
  database: { status: string; latencyMs: number | null };
  api: { status: string; timestamp: string };
  integration: {
    webhookSecretConfigured: boolean;
    processedCount: number;
    failedCount: number;
    pendingCount: number;
    recentEvents: Array<{
      id: string;
      eventId: string;
      eventType: string;
      processingStatus: string;
      receivedAt: string;
      processedAt: string | null;
      errorMessage: string | null;
    }>;
  };
}

export function AdminSystemView() {
  const { locale } = useApp();
  const isAr = locale === "ar";
  const [data, setData] = useState<SystemData | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function refresh() {
    const res = await fetch("/api/admin/system");
    if (res.ok) {
      setData((await res.json()) as SystemData);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/system")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: SystemData | null) => {
        if (active) setData(d);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function handleRetry(eventId: string) {
    setRetryingId(eventId);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/system/retry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId }),
      });
      const json = (await res.json().catch(() => ({}))) as { code?: string; error?: string };
      if (!res.ok) {
        setBanner({
          type: "err",
          text: json.error || (isAr ? "فشلت إعادة المحاولة." : "Retry failed."),
        });
      } else {
        setBanner({
          type: "ok",
          text: isAr
            ? `تمت معالجة الحدث (${json.code ?? "OK"}).`
            : `Event processed (${json.code ?? "OK"}).`,
        });
      }
      await refresh();
    } finally {
      setRetryingId(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={isAr ? "مراقبة النظام وتكامل Suriix.com" : "System Health & Integration"}
        subtitle={
          isAr
            ? "فحص حي لحالة قاعدة البيانات والـ API وصندوق أحداث التكامل مع إعادة المحاولة الآمنة (دون كشف أي أسرار)"
            : "Live health check for database, API, and Suriix.com integration inbox with safe retry (no secrets exposed)"
        }
        actions={
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-xs font-medium text-ink hover:border-line-strong"
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{isAr ? "تحديث" : "Refresh"}</span>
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
          {banner.type === "err" ? (
            <AlertCircle className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-accent-ink" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {data && (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-line bg-surface p-5">
              <span className="text-xs text-ink-muted">
                {isAr ? "قاعدة البيانات (Supabase)" : "Database (Supabase)"}
              </span>
              <div className="mt-2 flex items-center justify-between">
                <StatusBadge
                  label={data.database.status}
                  tone={data.database.status === "ok" ? "positive" : "danger"}
                />
                <span className="font-mono text-xs text-ink-secondary">
                  {data.database.latencyMs !== null ? `${data.database.latencyMs}ms` : "—"}
                </span>
              </div>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-5">
              <span className="text-xs text-ink-muted">
                {isAr ? "مفتاح Webhook للتكامل" : "Webhook secret"}
              </span>
              <div className="mt-2">
                <StatusBadge
                  label={
                    data.integration.webhookSecretConfigured
                      ? isAr
                        ? "مضبوط"
                        : "Configured"
                      : isAr
                        ? "غير مضبوط"
                        : "Missing"
                  }
                  tone={data.integration.webhookSecretConfigured ? "positive" : "warning"}
                />
              </div>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-5">
              <span className="text-xs text-ink-muted">
                {isAr ? "أحداث المزامنة" : "Sync events"}
              </span>
              <p className="mt-2 font-mono text-xs text-ink">
                OK: {data.integration.processedCount} · Pending: {data.integration.pendingCount} · Failed: {data.integration.failedCount}
              </p>
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-line bg-surface">
            <div className="border-b border-line px-5 py-3.5 text-sm font-medium text-ink">
              {isAr ? "الأحداث الواردة (IntegrationInboxEvent)" : "Inbound Integration Events"}
            </div>
            {data.integration.recentEvents.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-ink-muted">
                {isAr ? "لم تصل أحداث تكامل من Suriix.com بعد." : "No integration events received yet."}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-line bg-surface-raised/60 font-medium text-ink-secondary">
                      <th className="px-4 py-2.5 text-start">{isAr ? "الحدث" : "Event"}</th>
                      <th className="px-4 py-2.5 text-start">{isAr ? "معرّف العملية" : "Event ID"}</th>
                      <th className="px-4 py-2.5 text-start">{isAr ? "الحالة" : "Status"}</th>
                      <th className="px-4 py-2.5 text-start">{isAr ? "وقت الاستلام" : "Received"}</th>
                      <th className="px-4 py-2.5 text-start">{isAr ? "تفاصيل الخطأ" : "Error"}</th>
                      <th className="px-4 py-2.5 text-end">{isAr ? "إجراء" : "Action"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.integration.recentEvents.map((ev) => (
                      <tr key={ev.id} className="hover:bg-surface-raised/40">
                        <td className="px-4 py-3 font-mono font-medium text-ink">{ev.eventType}</td>
                        <td className="px-4 py-3 font-mono text-ink-muted">
                          <bdi dir="ltr">{ev.eventId}</bdi>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge
                            label={ev.processingStatus}
                            tone={
                              ev.processingStatus === "PROCESSED"
                                ? "positive"
                                : ev.processingStatus === "FAILED"
                                  ? "danger"
                                  : "warning"
                            }
                          />
                        </td>
                        <td className="px-4 py-3 font-mono text-ink-muted">
                          {ev.receivedAt.slice(0, 19).replace("T", " ")}
                        </td>
                        <td className="max-w-[220px] truncate px-4 py-3 text-[var(--danger-text)]">
                          {ev.errorMessage || "—"}
                        </td>
                        <td className="px-4 py-3 text-end">
                          {ev.processingStatus === "FAILED" || ev.processingStatus === "PENDING" ? (
                            <button
                              type="button"
                              disabled={retryingId === ev.eventId}
                              onClick={() => void handleRetry(ev.eventId)}
                              className="inline-flex h-7 items-center gap-1 rounded-lg border border-accent-border bg-accent-soft px-2.5 text-[11px] font-medium text-accent-ink hover:bg-accent hover:text-white disabled:opacity-50"
                            >
                              <RefreshCw className="h-3 w-3" />
                              <span>{isAr ? "إعادة المحاولة" : "Retry"}</span>
                            </button>
                          ) : (
                            <span className="text-ink-muted">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
