import { cn } from "@/lib/utils";

interface SuriixLogoProps {
  collapsed?: boolean;
  className?: string;
}

/**
 * Custom geometric mark for Suriix Clinic:
 * A precision medical cross nested inside a clipped obsidian/violet frame.
 */
export function SuriixLogo({ collapsed = false, className }: SuriixLogoProps) {
  return (
    <div className={cn("flex items-center gap-3 select-none", className)}>
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent-border bg-accent-soft text-accent-ink"
        aria-hidden="true"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="5"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path
            d="M12 7.5V16.5M7.5 12H16.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {!collapsed && (
        <div className="flex min-w-0 flex-col leading-tight">
          <span className="truncate text-[15px] font-semibold text-ink">
            <bdi dir="ltr">Suriix Clinic</bdi>
          </span>
          <span className="truncate text-[11px] text-ink-muted">
            <bdi dir="ltr">by Suriix</bdi>
          </span>
        </div>
      )}
    </div>
  );
}
