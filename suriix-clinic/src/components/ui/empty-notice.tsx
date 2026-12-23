import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyNoticeProps {
  title: string;
  description: string;
  className?: string;
}

export function EmptyNotice({ title, description, className }: EmptyNoticeProps) {
  return (
    <div
      role="status"
      className={cn(
        "flex items-start gap-3 rounded-2xl border border-accent-border bg-accent-soft/60 px-4 py-3.5 text-sm",
        className
      )}
    >
      <Info
        className="mt-0.5 h-4 w-4 shrink-0 text-accent-ink"
        strokeWidth={1.6}
        aria-hidden="true"
      />
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="font-medium text-ink">{title}</span>
        <span className="text-xs leading-relaxed text-ink-secondary">{description}</span>
      </div>
    </div>
  );
}
