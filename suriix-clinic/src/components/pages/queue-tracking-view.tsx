"use client";

import { useEffect, useState } from "react";
import { BellRing, Clock, Languages, Moon, Sun, Volume2, VolumeX } from "lucide-react";
import { SuriixLogo } from "@/components/brand/suriix-logo";
import { StatusBadge, type BadgeTone } from "@/components/ui/status-badge";
import { useApp } from "@/providers/app-providers";

interface TrackingPayload {
  ticketCode: string;
  status:
    | "WAITING"
    | "ALMOST_READY"
    | "CALLED"
    | "IN_CONSULTATION"
    | "COMPLETED"
    | "CANCELLED";
  aheadCount: number;
  proceedInstruction: boolean;
}

const statusTone: Record<TrackingPayload["status"], BadgeTone> = {
  WAITING: "neutral",
  ALMOST_READY: "warning",
  CALLED: "info",
  IN_CONSULTATION: "info",
  COMPLETED: "positive",
  CANCELLED: "danger",
};

export function QueueTrackingView({ token }: { token: string }) {
  const { theme, locale, toggleTheme, toggleLocale } = useApp();
  const isAr = locale === "ar";

  const [payload, setPayload] = useState<TrackingPayload | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "expired" | "preview">("loading");
  const [soundEnabled, setSoundEnabled] = useState(false);

  useEffect(() => {
    let source: EventSource | null = null;
    let active = true;

    async function connect() {
      try {
        const res = await fetch(`/api/queue/public/${encodeURIComponent(token)}`);
        if (!active) return;

        if (res.status === 503) {
          setState("preview");
          setPayload({
            ticketCode: "Q-DEMO",
            status: "WAITING",
            aheadCount: 2,
            proceedInstruction: false,
          });
          return;
        }
        if (res.status === 410 || res.status === 404 || !res.ok) {
          setState("expired");
          return;
        }

        const initial = (await res.json()) as TrackingPayload;
        setPayload(initial);
        setState("ready");

        source = new EventSource(`/api/queue/public/${encodeURIComponent(token)}/stream`);
        source.addEventListener("status", (event) => {
          const next = JSON.parse((event as MessageEvent).data) as TrackingPayload;
          setPayload(next);
          if (next.status === "CALLED" && soundEnabled) {
            try {
              const AudioCtx = window.AudioContext;
              const ctx = new AudioCtx();
              const osc = ctx.createOscillator();
              osc.frequency.value = 784;
              osc.connect(ctx.destination);
              osc.start();
              osc.stop(ctx.currentTime + 0.35);
            } catch {
              // Ignore autoplay restrictions
            }
          }
        });
        source.addEventListener("expired", () => {
          setState("expired");
          source?.close();
        });
      } catch {
        if (active) setState("expired");
      }
    }

    void connect();
    return () => {
      active = false;
      source?.close();
    };
  }, [token, soundEnabled]);

  function statusLabel(status: TrackingPayload["status"]): string {
    const map: Record<TrackingPayload["status"], { ar: string; en: string }> = {
      WAITING: { ar: "في الانتظار", en: "Waiting" },
      ALMOST_READY: { ar: "اقترب دورك", en: "Almost Ready" },
      CALLED: { ar: "حان دورك الآن", en: "Called" },
      IN_CONSULTATION: { ar: "داخل غرفة الطبيب", en: "In Consultation" },
      COMPLETED: { ar: "تمت الزيارة", en: "Completed" },
      CANCELLED: { ar: "تم الإلغاء", en: "Cancelled" },
    };
    return map[status][locale];
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="mb-6 flex w-full max-w-sm items-center justify-between">
        <SuriixLogo />
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleLocale}
            className="flex h-9 items-center gap-1 rounded-xl border border-line bg-surface px-2.5 text-xs text-ink-secondary"
          >
            <Languages className="h-4 w-4" strokeWidth={1.5} />
            <span>{isAr ? "EN" : "العربية"}</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink-secondary"
            aria-label="Theme"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>

      <main className="flex w-full max-w-sm flex-col items-center gap-5 rounded-2xl border border-line bg-surface p-6 text-center sm:p-8">
        {state === "loading" && (
          <p className="py-8 text-sm text-ink-muted">
            {isAr ? "جاري تحميل حالة الدور..." : "Loading queue status..."}
          </p>
        )}

        {state === "expired" && (
          <div className="flex flex-col items-center gap-2 py-6">
            <Clock className="h-8 w-8 text-ink-muted" strokeWidth={1.5} />
            <h1 className="text-lg font-medium text-ink">
              {isAr ? "انتهت صلاحية رابط المتابعة" : "Tracking link expired"}
            </h1>
            <p className="text-xs leading-relaxed text-ink-secondary">
              {isAr
                ? "تم إبطال هذا الرابط بعد انتهاء الانتظار أو الزيارة حمايةً للخصوصية."
                : "This link was invalidated after the visit ended to protect privacy."}
            </p>
          </div>
        )}

        {(state === "ready" || state === "preview") && payload && (
          <>
            <span className="text-xs font-medium text-ink-muted">
              {isAr ? "رقم الانتظار الخاص بك" : "Your ticket number"}
            </span>
            <span className="font-mono text-5xl font-semibold text-accent-ink">
              <bdi dir="ltr">{payload.ticketCode}</bdi>
            </span>

            <StatusBadge
              label={statusLabel(payload.status)}
              tone={statusTone[payload.status]}
            />

            {payload.status === "CALLED" ? (
              <div className="flex w-full flex-col items-center gap-2 rounded-xl border border-accent-border bg-accent-soft p-4">
                <BellRing className="h-6 w-6 text-accent-ink" strokeWidth={1.6} />
                <p className="text-sm font-medium text-ink">
                  {isAr
                    ? "حان دورك الآن، يرجى التوجه إلى غرفة الطبيب."
                    : "It is your turn now. Please proceed to the doctor's room."}
                </p>
              </div>
            ) : (
              <div className="w-full rounded-xl border border-line bg-surface-raised/60 p-4">
                <span className="text-xs text-ink-muted">
                  {isAr ? "الأشخاص قبلك" : "People ahead of you"}
                </span>
                <p className="mt-1 font-mono text-3xl font-medium text-ink tabular-nums">
                  {payload.aheadCount}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-line bg-surface-raised px-3.5 text-xs text-ink-secondary hover:text-ink"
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
                    : "Sound alert enabled"
                  : isAr
                    ? "تفعيل التنبيه الصوتي"
                    : "Enable sound alert"}
              </span>
            </button>

            {state === "preview" && (
              <p className="border-t border-line pt-3 text-[11px] text-ink-muted">
                {isAr
                  ? "وضع معاينة: التحديث الحي عبر SSE يتفعّل عند ضبط DATABASE_URL."
                  : "Preview mode: live SSE updates activate once DATABASE_URL is configured."}
              </p>
            )}
          </>
        )}
      </main>

      <p className="mt-5 max-w-sm text-center text-[11px] text-ink-muted">
        {isAr
          ? "لحماية الخصوصية، لا تعرض هذه الصفحة أي أسماء أو بيانات شخصية أو طبية."
          : "For privacy, this page never displays names or personal/medical information."}
      </p>
    </div>
  );
}
