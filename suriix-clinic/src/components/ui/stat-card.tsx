import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string;
  delta?: string;
  demoTag?: string;
  icon: LucideIcon;
  accent?: boolean;
  className?: string;
}

export function StatCard({
  label,
  value,
  delta,
  demoTag,
  icon: Icon,
  accent = false,
  className,
}: StatCardProps) {
  return (
    <article
      className={cn(
        "flex flex-col justify-between gap-4 rounded-2xl border p-5 transition-colors",
        accent
          ? "border-accent-border bg-surface"
          : "border-line bg-surface hover:border-line-strong",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="text-sm text-ink-secondary">{label}</span>
          <span className="font-mono text-2xl font-medium tracking-tight text-ink tabular-nums sm:text-[26px]">
            <bdi dir="ltr">{value}</bdi>
          </span>
        </div>
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
            accent
              ? "border-accent-border bg-accent-soft text-accent-ink"
              : "border-line bg-surface-raised text-ink-secondary"
          )}
          aria-hidden="true"
        >
          <Icon className="h-[18px] w-[18px]" strokeWidth={1.5} />
        </span>
      </div>

      {(delta || demoTag) && (
        <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
          <span className="truncate text-xs text-ink-muted">{delta ?? ""}</span>
          {demoTag && (
            <span className="shrink-0 rounded-md border border-line bg-surface-raised px-2 py-0.5 text-[11px] font-medium text-ink-muted">
              {demoTag}
            </span>
          )}
        </div>
      )}
    </article>
  );
}
