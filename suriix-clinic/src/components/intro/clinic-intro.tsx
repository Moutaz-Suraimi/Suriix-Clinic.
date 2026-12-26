"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { Activity, CalendarDays, FileText, Users, X } from "lucide-react";

const STORAGE_KEY = "suriix-clinic-intro-seen-v2";

export function ClinicIntro() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(STORAGE_KEY) !== "1") {
        setVisible(true);
      }
    } catch {
      // If storage is unavailable, keep the intro usable for this visit.
      setVisible(true);
    }
  }, []);

  const dismiss = useCallback(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // The intro can still be dismissed when storage is unavailable.
    }
    setVisible(false);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(dismiss, 7800);
    return () => window.clearTimeout(timer);
  }, [visible, dismiss]);

  if (!visible) return null;

  return (
    <section
      aria-label="Suriix Clinic introduction"
      aria-modal="true"
      role="dialog"
      className="clinic-intro fixed inset-0 z-[100] flex min-h-screen items-center justify-center overflow-hidden bg-[#050308] px-5 py-10 text-white"
    >
      <div className="clinic-intro-glow pointer-events-none absolute inset-0" />
      <div className="clinic-intro-grid pointer-events-none absolute inset-0 opacity-30" />

      <button
        type="button"
        onClick={dismiss}
        className="absolute right-5 top-5 z-20 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-sm text-white/70 transition hover:border-white/30 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
        aria-label="تخطي المقدمة"
      >
        تخطي المقدمة
        <X size={16} aria-hidden="true" />
      </button>

      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-col items-center text-center">
        <div className="clinic-intro-mark relative mb-7 flex h-28 w-28 items-center justify-center rounded-[2rem] border border-violet-300/20 bg-gradient-to-br from-[#3A015E]/70 to-[#12091d] shadow-[0_0_90px_rgba(116,40,190,0.28)] sm:h-32 sm:w-32">
          <div className="absolute inset-2 rounded-[1.5rem] border border-white/10" />
          <Image
            src="/suriix-clinic-logo.png"
            alt="Suriix Clinic"
            width={112}
            height={112}
            priority
            className="relative h-20 w-20 object-contain sm:h-24 sm:w-24"
          />
        </div>

        <p className="clinic-intro-eyebrow mb-3 text-xs font-semibold tracking-[0.32em] text-violet-200/75 sm:text-sm">
          THE FUTURE OF CARE
        </p>
        <h1 className="clinic-intro-title text-4xl font-semibold tracking-tight sm:text-6xl">
          Suriix <span className="text-violet-300">Clinic</span>
        </h1>
        <p className="clinic-intro-copy mt-5 max-w-xl text-base leading-8 text-white/65 sm:text-lg">
          منصة واحدة لإدارة رعاية صحية أكثر ذكاءً.
        </p>
        <p className="mt-1 text-sm text-white/40">
          Healthcare Management, Reimagined.
        </p>

        <div className="clinic-intro-features mt-10 grid w-full max-w-xl grid-cols-4 gap-2 sm:gap-4">
          {[
            { label: "المرضى", Icon: Users },
            { label: "المواعيد", Icon: CalendarDays },
            { label: "الملفات", Icon: FileText },
            { label: "الرعاية", Icon: Activity },
          ].map(({ label, Icon }) => (
            <div
              key={label}
              className="flex flex-col items-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.035] px-2 py-4 text-xs text-white/55 sm:py-5 sm:text-sm"
            >
              <Icon size={20} strokeWidth={1.6} className="text-violet-300" />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="clinic-intro-progress absolute inset-x-0 bottom-0 h-[3px] bg-white/10">
        <div className="h-full origin-right bg-gradient-to-l from-violet-300 via-violet-500 to-[#3A015E]" />
      </div>

      <style jsx global>{`
        .clinic-intro-glow {
          background:
            radial-gradient(ellipse at 50% 38%, rgba(91, 25, 135, .34), transparent 43%),
            radial-gradient(ellipse at 50% 100%, rgba(58, 1, 94, .22), transparent 52%);
          animation: clinicGlow 5s ease-in-out infinite alternate;
        }
        .clinic-intro-grid {
          background-image: linear-gradient(rgba(255,255,255,.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.025) 1px, transparent 1px);
          background-size: 56px 56px;
          mask-image: radial-gradient(ellipse at center, black, transparent 78%);
        }
        .clinic-intro-mark { animation: clinicMarkIn 900ms cubic-bezier(.2,.8,.2,1) both; }
        .clinic-intro-eyebrow, .clinic-intro-title, .clinic-intro-copy, .clinic-intro-features {
          animation: clinicTextIn 800ms 180ms cubic-bezier(.2,.8,.2,1) both;
        }
        .clinic-intro-progress > div { animation: clinicProgress 7.8s linear forwards; }
        @keyframes clinicGlow { from { opacity: .65; transform: scale(1); } to { opacity: 1; transform: scale(1.08); } }
        @keyframes clinicMarkIn { from { opacity: 0; transform: translateY(18px) scale(.86); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes clinicTextIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes clinicProgress { from { transform: scaleX(1); } to { transform: scaleX(0); } }
        @media (prefers-reduced-motion: reduce) {
          .clinic-intro-glow, .clinic-intro-mark, .clinic-intro-eyebrow, .clinic-intro-title, .clinic-intro-copy, .clinic-intro-features, .clinic-intro-progress > div {
            animation: none !important;
          }
        }
      `}</style>
    </section>
  );
}
