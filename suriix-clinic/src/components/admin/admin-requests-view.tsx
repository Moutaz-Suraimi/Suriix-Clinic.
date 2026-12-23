"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { useApp } from "@/providers/app-providers";

interface ReqRow {
  id: string;
  clinicName: string;
  specialty: string;
  contactName: string;
  phone: string;
  email: string;
  requestedPlan: string;
  status: string;
  createdAt: string;
}

export function AdminRequestsView() {
  const { locale } = useApp();
  const isAr = locale === "ar";
  const [requests, setRequests] = useState<ReqRow[]>([]);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    const r = await fetch("/api/admin/requests");
    if (r.ok) {
      const d = (await r.json()) as { requests: ReqRow[] };
      setRequests(d.requests);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/requests")
      .then((r) => (r.ok ? r.json() : { requests: [] }))
      .then((d: { requests: ReqRow[] }) => {
        if (!active) return;
        setRequests(d.requests);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function updateStatus(id: string, status: string) {
    const res = await fetch(`/api/admin/requests/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) await refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={isAr ? "طلبات تسجيل العيادات" : "Clinic Registration Requests"}
        subtitle={
          isAr
            ? "مراجعة الطلبات الواردة من صفحة /subscribe وقبولها أو رفضها مع تسجيل العمليات"
            : "Review incoming requests from /subscribe with audited status updates"
        }
      />

      <section className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-raised/60 text-xs font-medium text-ink-secondary">
                <th className="px-4 py-3 text-start">{isAr ? "العيادة" : "Clinic"}</th>
                <th className="px-4 py-3 text-start">{isAr ? "المسؤول" : "Contact"}</th>
                <th className="px-4 py-3 text-start">{isAr ? "الباقة المطلوبة" : "Plan"}</th>
                <th className="px-4 py-3 text-start">{isAr ? "الحالة" : "Status"}</th>
                <th className="px-4 py-3 text-end">{isAr ? "تغيير الحالة" : "Update"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-xs text-ink-muted">{isAr ? "جاري التحميل..." : "Loading..."}</td></tr>
              ) : requests.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-xs text-ink-muted">{isAr ? "لا توجد طلبات تسجيل جديدة بعد." : "No registration requests yet."}</td></tr>
              ) : (
                requests.map((req) => (
                  <tr key={req.id} className="hover:bg-surface-raised/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{req.clinicName}</p>
                      <p className="text-[11px] text-ink-muted">{req.specialty}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-secondary">
                      <p>{req.contactName}</p>
                      <p className="font-mono text-[11px] text-ink-muted">{req.phone} · {req.email}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-ink">{req.requestedPlan}</td>
                    <td className="px-4 py-3"><StatusBadge label={req.status} tone={req.status === "APPROVED" ? "positive" : req.status === "REJECTED" ? "danger" : "warning"} /></td>
                    <td className="px-4 py-3 text-end">
                      <select
                        value={req.status}
                        onChange={(e) => updateStatus(req.id, e.target.value)}
                        className="h-8 rounded-lg border border-line bg-surface-raised px-2 text-xs text-ink"
                      >
                        <option value="NEW">NEW</option>
                        <option value="IN_REVIEW">IN_REVIEW</option>
                        <option value="APPROVED">APPROVED</option>
                        <option value="REJECTED">REJECTED</option>
                        <option value="CONVERTED">CONVERTED</option>
                      </select>
                    </td>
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
