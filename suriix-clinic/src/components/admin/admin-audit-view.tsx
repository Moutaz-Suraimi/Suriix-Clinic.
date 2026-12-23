"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { useApp } from "@/providers/app-providers";

interface LogRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
  actor: { username: string; fullName: string; role: string } | null;
  clinic: { nameAr: string; slug: string } | null;
}

export function AdminAuditView() {
  const { locale } = useApp();
  const isAr = locale === "ar";
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/audit")
      .then((r) => (r.ok ? r.json() : { logs: [] }))
      .then((d: { logs: LogRow[] }) => {
        if (!active) return;
        setLogs(d.logs);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={isAr ? "سجل العمليات الإدارية والتدقيق" : "Platform Audit Logs"}
        subtitle={
          isAr
            ? "سجل كامل للعمليات الحساسة وتغييرات الحسابات والعيادات والتكامل"
            : "Immutable audit trail of sensitive platform, clinic, and integration events"
        }
      />

      <section className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-raised/60 text-xs font-medium text-ink-secondary">
                <th className="px-4 py-3 text-start">{isAr ? "العملية" : "Action"}</th>
                <th className="px-4 py-3 text-start">{isAr ? "المنفّذ" : "Actor"}</th>
                <th className="px-4 py-3 text-start">{isAr ? "العيادة" : "Clinic"}</th>
                <th className="px-4 py-3 text-start">{isAr ? "الكيان" : "Entity"}</th>
                <th className="px-4 py-3 text-end">{isAr ? "التاريخ" : "Timestamp"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-xs text-ink-muted">{isAr ? "جاري التحميل..." : "Loading..."}</td></tr>
              ) : logs.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-xs text-ink-muted">{isAr ? "لا توجد سجلات عمليات بعد." : "No audit logs yet."}</td></tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-surface-raised/40">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-accent-ink">{log.action}</td>
                    <td className="px-4 py-3 text-xs text-ink">{log.actor ? `${log.actor.fullName} (${log.actor.role})` : "system"}</td>
                    <td className="px-4 py-3 text-xs text-ink-secondary">{log.clinic?.nameAr ?? "—"}</td>
                    <td className="px-4 py-3 font-mono text-xs text-ink-muted">{log.entityType}</td>
                    <td className="px-4 py-3 text-end font-mono text-xs text-ink-muted">{log.createdAt.slice(0, 19).replace("T", " ")}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
