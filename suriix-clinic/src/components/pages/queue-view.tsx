"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  Plus,
  BellRing,
  Clock,
  CheckCircle2,
  XCircle,
  Copy,
  Download,
  Printer,
  Share2,
  QrCode,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  ACTIVE_DEMO_CLINIC_ID,
  DEMO_DOCTORS,
  DEMO_PATIENTS,
} from "@/data/demo-data";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyNotice } from "@/components/ui/empty-notice";
import { StatusBadge, type BadgeTone } from "@/components/ui/status-badge";
import { SuriixLogo } from "@/components/brand/suriix-logo";
import { useApp } from "@/providers/app-providers";

type QueueStatus =
  | "WAITING"
  | "ALMOST_READY"
  | "CALLED"
  | "IN_CONSULTATION"
  | "COMPLETED"
  | "CANCELLED";

interface DemoQueueEntry {
  id: string;
  clinicId: string;
  ticketCode: string;
  ticketNumber: number;
  patientCode: string;
  patientLabelAr: string;
  patientLabelEn: string;
  doctorId: string;
  doctorNameAr: string;
  doctorNameEn: string;
  registeredAt: string;
  calledAt: string | null;
  status: QueueStatus;
  trackingToken: string;
}

const CLINIC_DOCTORS = DEMO_DOCTORS.filter((d) => d.id !== "DEMO-DR-04");

const INITIAL_QUEUE: DemoQueueEntry[] = [
  {
    id: "q-1",
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    ticketCode: "Q-001",
    ticketNumber: 1,
    patientCode: "DEMO-PT-001",
    patientLabelAr: "ملف تجريبي #001",
    patientLabelEn: "Demo Profile #001",
    doctorId: CLINIC_DOCTORS[0].id,
    doctorNameAr: CLINIC_DOCTORS[0].name.ar,
    doctorNameEn: CLINIC_DOCTORS[0].name.en,
    registeredAt: "09:15",
    calledAt: "09:30",
    status: "IN_CONSULTATION",
    trackingToken: "demo-token-q001-preview",
  },
  {
    id: "q-2",
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    ticketCode: "Q-002",
    ticketNumber: 2,
    patientCode: "DEMO-PT-002",
    patientLabelAr: "ملف تجريبي #002",
    patientLabelEn: "Demo Profile #002",
    doctorId: CLINIC_DOCTORS[0].id,
    doctorNameAr: CLINIC_DOCTORS[0].name.ar,
    doctorNameEn: CLINIC_DOCTORS[0].name.en,
    registeredAt: "09:28",
    calledAt: null,
    status: "ALMOST_READY",
    trackingToken: "demo-token-q002-preview",
  },
  {
    id: "q-3",
    clinicId: ACTIVE_DEMO_CLINIC_ID,
    ticketCode: "Q-003",
    ticketNumber: 3,
    patientCode: "DEMO-PT-003",
    patientLabelAr: "ملف تجريبي #003",
    patientLabelEn: "Demo Profile #003",
    doctorId: CLINIC_DOCTORS[1].id,
    doctorNameAr: CLINIC_DOCTORS[1].name.ar,
    doctorNameEn: CLINIC_DOCTORS[1].name.en,
    registeredAt: "09:40",
    calledAt: null,
    status: "WAITING",
    trackingToken: "demo-token-q003-preview",
  },
];

const statusTone: Record<QueueStatus, BadgeTone> = {
  WAITING: "neutral",
  ALMOST_READY: "warning",
  CALLED: "info",
  IN_CONSULTATION: "info",
  COMPLETED: "positive",
  CANCELLED: "danger",
};

function makeRandomDemoToken(): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function playCallChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
  } catch {
    // Audio playback may be blocked by browser policy
  }
}

export function QueueView() {
  const { locale, dict } = useApp();
  const isAr = locale === "ar";

  const [entries, setEntries] = useState<DemoQueueEntry[]>(INITIAL_QUEUE);
  const [doctorFilter, setDoctorFilter] = useState<string>("all");
  const [selectedPatient, setSelectedPatient] = useState<string>(DEMO_PATIENTS[0].id);
  const [selectedDoctor, setSelectedDoctor] = useState<string>(CLINIC_DOCTORS[0].id);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [ticketEntry, setTicketEntry] = useState<DemoQueueEntry | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";

  useEffect(() => {
    let cancelled = false;
    async function generateQr() {
      if (!ticketEntry) {
        setQrDataUrl("");
        return;
      }
      const url = `${origin}/queue/${ticketEntry.trackingToken}`;
      try {
        const dataUrl = await QRCode.toDataURL(url, {
          width: 240,
          margin: 2,
          color: { dark: "#111116", light: "#ffffff" },
        });
        if (!cancelled) setQrDataUrl(dataUrl);
      } catch {
        if (!cancelled) setQrDataUrl("");
      }
    }
    void generateQr();
    return () => {
      cancelled = true;
    };
  }, [ticketEntry, origin]);

  function statusLabel(status: QueueStatus): string {
    const map: Record<QueueStatus, { ar: string; en: string }> = {
      WAITING: { ar: "في الانتظار", en: "Waiting" },
      ALMOST_READY: { ar: "قريب من دوره", en: "Almost Ready" },
      CALLED: { ar: "تم الاستدعاء", en: "Called" },
      IN_CONSULTATION: { ar: "داخل العيادة", en: "In Consultation" },
      COMPLETED: { ar: "مكتمل", en: "Completed" },
      CANCELLED: { ar: "ملغي", en: "Cancelled" },
    };
    return map[status][locale];
  }

  const enriched = useMemo(() => {
    const countByDoctor = new Map<string, number>();
    return entries.map((entry) => {
      const waiting = entry.status === "WAITING" || entry.status === "ALMOST_READY";
      const ahead = countByDoctor.get(entry.doctorId) ?? 0;
      if (waiting) countByDoctor.set(entry.doctorId, ahead + 1);
      return { ...entry, aheadCount: waiting ? ahead : 0 };
    });
  }, [entries]);

  const activeEntries = useMemo(
    () =>
      enriched.filter((entry) => {
        if (doctorFilter !== "all" && entry.doctorId !== doctorFilter) return false;
        return entry.status !== "COMPLETED" && entry.status !== "CANCELLED";
      }),
    [enriched, doctorFilter]
  );

  const historyEntries = useMemo(
    () =>
      enriched.filter((entry) => {
        if (doctorFilter !== "all" && entry.doctorId !== doctorFilter) return false;
        return entry.status === "COMPLETED" || entry.status === "CANCELLED";
      }),
    [enriched, doctorFilter]
  );

  function handleAddToQueue() {
    const patient = DEMO_PATIENTS.find((p) => p.id === selectedPatient) ?? DEMO_PATIENTS[0];
    const doctor = CLINIC_DOCTORS.find((d) => d.id === selectedDoctor) ?? CLINIC_DOCTORS[0];
    const maxNum = entries
      .filter((e) => e.doctorId === doctor.id)
      .reduce((acc, item) => Math.max(acc, item.ticketNumber), 0);
    const nextNum = maxNum + 1;
    const nowTime = new Date().toTimeString().slice(0, 5);

    const created: DemoQueueEntry = {
      id: `q-${Date.now()}`,
      clinicId: ACTIVE_DEMO_CLINIC_ID,
      ticketNumber: nextNum,
      ticketCode: `Q-${String(nextNum).padStart(3, "0")}`,
      patientCode: patient.id,
      patientLabelAr: patient.label.ar,
      patientLabelEn: patient.label.en,
      doctorId: doctor.id,
      doctorNameAr: doctor.name.ar,
      doctorNameEn: doctor.name.en,
      registeredAt: nowTime,
      calledAt: null,
      status: "WAITING",
      trackingToken: makeRandomDemoToken(),
    };

    setEntries((prev) => [...prev, created]);
    setTicketEntry(created);
    setFeedback(
      isAr
        ? `تم إنشاء تذكرة الانتظار ${created.ticketCode} ورابط متابعة آمن.`
        : `Created waiting ticket ${created.ticketCode} with a secure tracking link.`
    );
  }

  function updateStatus(id: string, nextStatus: QueueStatus) {
    const nowTime = new Date().toTimeString().slice(0, 5);
    setEntries((prev) =>
      prev.map((entry) => {
        if (entry.id !== id) return entry;
        return {
          ...entry,
          status: nextStatus,
          calledAt: nextStatus === "CALLED" ? nowTime : entry.calledAt,
        };
      })
    );

    if (nextStatus === "CALLED") {
      if (soundEnabled) playCallChime();
      setFeedback(
        isAr
          ? "حان دور المريض الآن — تم تحديث الحالة وتسجيل وقت الاستدعاء."
          : "Patient called — status updated and call time recorded."
      );
    }
  }

  function delayEntry(id: string) {
    setEntries((prev) => {
      const target = prev.find((e) => e.id === id);
      if (!target) return prev;
      return [...prev.filter((e) => e.id !== id), { ...target, status: "WAITING" }];
    });
  }

  async function copyTrackingLink(entry: DemoQueueEntry) {
    const url = `${origin}/queue/${entry.trackingToken}`;
    try {
      await navigator.clipboard.writeText(url);
      setFeedback(isAr ? "تم نسخ رابط المتابعة الآمن." : "Tracking link copied.");
    } catch {
      setFeedback(url);
    }
  }

  function buildWhatsAppQueueLink(entry: DemoQueueEntry): string {
    const url = `${origin}/queue/${entry.trackingToken}`;
    const text = isAr
      ? `رقم الانتظار الخاص بك: ${entry.ticketCode}\nتابع حالة دورك مباشرة عبر الرابط الآمن:\n${url}`
      : `Your waiting ticket: ${entry.ticketCode}\nTrack your turn safely here:\n${url}`;
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="no-print flex flex-col gap-6">
        <PageHeader
          title={dict.nav.queue}
          subtitle={
            isAr
              ? "إدارة غرفة الانتظار وإصدار تذاكر QR وروابط متابعة عامة دون تسجيل دخول للمرضى"
              : "Manage waiting room queues, issue QR tickets, and share privacy-safe tracking links"
          }
          badge={dict.brand.demoTag}
          actions={
            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-line bg-surface px-3.5 text-xs font-medium text-ink-secondary hover:text-ink"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-accent-ink" strokeWidth={1.5} />
              ) : (
                <VolumeX className="h-4 w-4" strokeWidth={1.5} />
              )}
              <span>
                {soundEnabled
                  ? isAr
                    ? "التنبيه الصوتي مفعّل"
                    : "Sound alert on"
                  : isAr
                    ? "التنبيه الصوتي متوقف"
                    : "Sound alert off"}
              </span>
            </button>
          }
        />

        <EmptyNotice
          title={isAr ? "وضع المعاينة — المرحلة 4" : "Preview Mode — Stage 4"}
          description={
            isAr
              ? "تم تجهيز مسارات الخادم (/api/queue) والبث الحي SSE (/api/queue/public/[token]/stream) مع تخزين تجزئة SHA-256 فقط لروابط المتابعة وإبطالها تلقائياً عند الانتهاء."
              : "Server APIs (/api/queue) and live SSE stream (/api/queue/public/[token]/stream) are ready with SHA-256 token hashing and automatic revocation on completion."
          }
        />

        {feedback && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-xl border border-accent-border bg-accent-soft/60 px-4 py-2.5 text-xs text-ink"
          >
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="font-medium text-accent-ink hover:underline"
            >
              {dict.topbar.markAllRead}
            </button>
          </div>
        )}

        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-end">
          <label className="flex flex-1 flex-col gap-1.5">
            <span className="text-xs font-medium text-ink-secondary">
              {isAr ? "ملف المريض" : "Patient"}
            </span>
            <select
              value={selectedPatient}
              onChange={(e) => setSelectedPatient(e.target.value)}
              className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:outline-none"
            >
              {DEMO_PATIENTS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id} — {p.label[locale]}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-1 flex-col gap-1.5">
            <span className="text-xs font-medium text-ink-secondary">
              {isAr ? "الطبيب المسؤول" : "Doctor"}
            </span>
            <select
              value={selectedDoctor}
              onChange={(e) => setSelectedDoctor(e.target.value)}
              className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:outline-none"
            >
              {CLINIC_DOCTORS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name[locale]} — {d.specialty[locale]}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={handleAddToQueue}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-xs font-medium text-white hover:bg-accent-hover"
          >
            <Plus className="h-4 w-4" strokeWidth={1.6} />
            <span>{isAr ? "إضافة لقائمة الانتظار" : "Add to queue"}</span>
          </button>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDoctorFilter("all")}
              className={
                doctorFilter === "all"
                  ? "h-8 rounded-lg bg-accent-soft px-3 text-xs font-medium text-accent-ink border border-accent-border"
                  : "h-8 rounded-lg border border-line bg-surface px-3 text-xs text-ink-secondary hover:text-ink"
              }
            >
              {isAr ? "جميع الطوابير" : "All queues"}
            </button>
            {CLINIC_DOCTORS.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDoctorFilter(d.id)}
                className={
                  doctorFilter === d.id
                    ? "h-8 rounded-lg bg-accent-soft px-3 text-xs font-medium text-accent-ink border border-accent-border"
                    : "h-8 rounded-lg border border-line bg-surface px-3 text-xs text-ink-secondary hover:text-ink"
                }
              >
                {d.name[locale]}
              </button>
            ))}
          </div>
          <span className="text-xs text-ink-muted tabular-nums">
            {activeEntries.length} {isAr ? "في الانتظار حالياً" : "active"}
          </span>
        </div>

        <section className="overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-raised/60">
                  <th className="px-4 py-3 text-start text-xs font-medium text-ink-secondary">
                    {isAr ? "رقم التذكرة" : "Ticket"}
                  </th>
                  <th className="px-4 py-3 text-start text-xs font-medium text-ink-secondary">
                    {isAr ? "المريض" : "Patient"}
                  </th>
                  <th className="px-4 py-3 text-start text-xs font-medium text-ink-secondary">
                    {isAr ? "الطبيب" : "Doctor"}
                  </th>
                  <th className="px-4 py-3 text-start text-xs font-medium text-ink-secondary">
                    {isAr ? "وقت التسجيل" : "Checked in"}
                  </th>
                  <th className="px-4 py-3 text-start text-xs font-medium text-ink-secondary">
                    {isAr ? "قبله" : "Ahead"}
                  </th>
                  <th className="px-4 py-3 text-start text-xs font-medium text-ink-secondary">
                    {isAr ? "الحالة" : "Status"}
                  </th>
                  <th className="px-4 py-3 text-end text-xs font-medium text-ink-secondary">
                    {isAr ? "إجراءات" : "Actions"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {activeEntries.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-ink-muted">
                      {dict.common.noResults}
                    </td>
                  </tr>
                ) : (
                  activeEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-surface-raised/40">
                      <td className="px-4 py-3 font-mono text-sm font-medium text-accent-ink">
                        <bdi dir="ltr">{entry.ticketCode}</bdi>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col leading-tight">
                          <span className="text-xs font-medium text-ink">
                            {isAr ? entry.patientLabelAr : entry.patientLabelEn}
                          </span>
                          <span className="font-mono text-[11px] text-ink-muted">
                            <bdi dir="ltr">{entry.patientCode}</bdi>
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-secondary">
                        {isAr ? entry.doctorNameAr : entry.doctorNameEn}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-ink-secondary">
                        <bdi dir="ltr">{entry.registeredAt}</bdi>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-ink tabular-nums">
                        {entry.aheadCount}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          label={statusLabel(entry.status)}
                          tone={statusTone[entry.status]}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateStatus(entry.id, "CALLED")}
                            title={isAr ? "استدعاء" : "Call"}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-accent-border bg-accent-soft px-2.5 text-[11px] font-medium text-accent-ink hover:bg-accent hover:text-white"
                          >
                            <BellRing className="h-3.5 w-3.5" strokeWidth={1.6} />
                            <span>{isAr ? "استدعاء" : "Call"}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => delayEntry(entry.id)}
                            title={isAr ? "تأجيل" : "Delay"}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-raised text-ink-secondary hover:text-ink"
                          >
                            <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateStatus(entry.id, "COMPLETED")}
                            title={isAr ? "إكمال" : "Complete"}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-raised text-[var(--positive-text)] hover:border-[var(--positive-text)]/40"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateStatus(entry.id, "CANCELLED")}
                            title={isAr ? "إلغاء" : "Cancel"}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-raised text-[var(--danger-text)] hover:border-[var(--danger-text)]/40"
                          >
                            <XCircle className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setTicketEntry(entry)}
                            title={isAr ? "التذكرة وQR" : "Ticket & QR"}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-raised text-ink-secondary hover:text-accent-ink"
                          >
                            <QrCode className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {historyEntries.length > 0 && (
          <section className="flex flex-col gap-2.5">
            <h2 className="text-sm font-medium text-ink">
              {isAr ? "سجل الانتظار السابق" : "Previous queue history"}
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {historyEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between rounded-xl border border-line bg-surface px-4 py-3 text-xs"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="font-mono font-medium text-ink">
                      <bdi dir="ltr">{entry.ticketCode}</bdi>
                    </span>
                    <span className="text-ink-muted">
                      {isAr ? entry.doctorNameAr : entry.doctorNameEn}
                    </span>
                  </div>
                  <StatusBadge
                    label={statusLabel(entry.status)}
                    tone={statusTone[entry.status]}
                  />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {ticketEntry && (
        <section className="print-sheet mx-auto flex w-full max-w-md flex-col items-center gap-4 rounded-2xl border border-accent-border bg-surface p-6 text-center">
          <SuriixLogo />
          <div className="flex flex-col gap-1">
            <span className="text-xs text-ink-muted">
              {isAr ? "تذكرة انتظار" : "Waiting Ticket"}
            </span>
            <span className="font-mono text-4xl font-semibold text-accent-ink">
              <bdi dir="ltr">{ticketEntry.ticketCode}</bdi>
            </span>
          </div>

          {qrDataUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrDataUrl}
              alt={ticketEntry.ticketCode}
              className="h-44 w-44 rounded-xl border border-line bg-white p-2"
            />
          )}

          <p className="text-xs text-ink-secondary">
            {isAr
              ? "امسح الرمز لمتابعة دورك من هاتفك دون الحاجة لتسجيل الدخول."
              : "Scan the QR code to track your turn from your phone without signing in."}
          </p>

          <div className="no-print flex w-full flex-wrap items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => copyTrackingLink(ticketEntry)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface-raised px-3 text-xs font-medium text-ink hover:border-line-strong"
            >
              <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>{isAr ? "نسخ الرابط" : "Copy link"}</span>
            </button>
            {qrDataUrl && (
              <a
                href={qrDataUrl}
                download={`${ticketEntry.ticketCode}-qr.png`}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface-raised px-3 text-xs font-medium text-ink hover:border-line-strong"
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>{isAr ? "تحميل QR" : "Download QR"}</span>
              </a>
            )}
            <a
              href={buildWhatsAppQueueLink(ticketEntry)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-accent-border bg-accent-soft px-3 text-xs font-medium text-accent-ink hover:bg-accent hover:text-white"
            >
              <Share2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-3 text-xs font-medium text-white hover:bg-accent-hover"
            >
              <Printer className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>{isAr ? "طباعة التذكرة" : "Print"}</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
