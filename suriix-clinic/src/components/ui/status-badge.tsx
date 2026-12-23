import { cn } from "@/lib/utils";

export type BadgeTone = "positive" | "warning" | "danger" | "info" | "neutral";

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  positive: "bg-[var(--positive-bg)] text-[var(--positive-text)]",
  warning: "bg-[var(--warning-bg)] text-[var(--warning-text)]",
  danger: "bg-[var(--danger-bg)] text-[var(--danger-text)]",
  info: "bg-[var(--info-bg)] text-[var(--info-text)]",
  neutral: "bg-surface-raised text-ink-secondary",
};

const dotClasses: Record<BadgeTone, string> = {
  positive: "bg-[var(--positive-text)]",
  warning: "bg-[var(--warning-text)]",
  danger: "bg-[var(--danger-text)]",
  info: "bg-[var(--info-text)]",
  neutral: "bg-ink-muted",
};

export function StatusBadge({ label, tone = "neutral", className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap",
        toneClasses[tone],
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", dotClasses[tone])} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
