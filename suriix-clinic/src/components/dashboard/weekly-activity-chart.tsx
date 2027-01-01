"use client";

import { useApp } from "@/providers/app-providers";

export interface WeeklyActivityPoint {
  date?: string;
  day: { ar: string; en: string };
  scheduled: number;
  completed: number;
}

interface WeeklyActivityChartProps {
  data: WeeklyActivityPoint[];
}

export function WeeklyActivityChart({ data }: WeeklyActivityChartProps) {
  const { locale, dict } = useApp();
  const maxVal = Math.max(...data.map((d) => Math.max(d.scheduled, d.completed)), 1);
  const total = data.reduce((acc, d) => acc + d.scheduled + d.completed, 0);

  return (
    <section className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-medium text-ink">{dict.dashboard.chart.title}</h2>
          <p className="text-xs text-ink-muted">
            {total === 0
              ? locale === "ar"
                ? "لا توجد زيارات أو تذاكر انتظار مسجلة خلال آخر 7 أيام."
                : "No visits or queue entries recorded in the last 7 days."
              : dict.dashboard.chart.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-ink-secondary">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-accent" aria-hidden="true" />
            <span>{dict.dashboard.chart.visits}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm bg-ink-muted/35"
              aria-hidden="true"
            />
            <span>{dict.dashboard.chart.completed}</span>
          </span>
        </div>
      </div>

      <div className="grid h-56 grid-cols-7 items-end gap-2 border-b border-line pb-3 pt-4 sm:gap-4">
        {data.map((point) => {
          const scheduledPct = point.scheduled > 0 ? Math.max((point.scheduled / maxVal) * 100, 8) : 2;
          const completedPct = point.completed > 0 ? Math.max((point.completed / maxVal) * 100, 6) : 2;

          return (
            <div
              key={point.date ?? point.day.en}
              className="group flex h-full flex-col items-center justify-end gap-2"
            >
              <div className="flex h-full w-full items-end justify-center gap-1 sm:gap-1.5">
                <div
                  className={
                    point.scheduled > 0
                      ? "w-full max-w-[18px] rounded-t-md bg-accent transition-opacity group-hover:opacity-90"
                      : "w-full max-w-[18px] rounded-t-md bg-line"
                  }
                  style={{ height: `${scheduledPct}%` }}
                  title={`${dict.dashboard.chart.visits}: ${point.scheduled}`}
                />
                <div
                  className={
                    point.completed > 0
                      ? "w-full max-w-[18px] rounded-t-md bg-ink-muted/35 transition-colors group-hover:bg-ink-muted/50"
                      : "w-full max-w-[18px] rounded-t-md bg-line/60"
                  }
                  style={{ height: `${completedPct}%` }}
                  title={`${dict.dashboard.chart.completed}: ${point.completed}`}
                />
              </div>
              <span className="font-mono text-[10px] text-ink-muted tabular-nums">
                {point.completed}/{point.scheduled}
              </span>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-7 gap-2 text-center sm:gap-4">
        {data.map((point) => (
          <span
            key={`${point.date ?? point.day.en}-label`}
            className="truncate text-xs text-ink-secondary"
          >
            {point.day[locale]}
          </span>
        ))}
      </div>
    </section>
  );
}
