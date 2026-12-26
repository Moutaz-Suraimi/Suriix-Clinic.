import Image from "next/image";
import { cn } from "@/lib/utils";

interface SuriixLogoProps {
  collapsed?: boolean;
  className?: string;
}

/** Suriix Clinic brand mark and wordmark used in the application sidebar. */
export function SuriixLogo({ collapsed = false, className }: SuriixLogoProps) {
  return (
    <div className={cn("flex items-center gap-3 select-none", className)}>
      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-white p-1.5 shadow-sm">
        <Image
          src="/suriix-clinic-logo.png"
          alt="Suriix Clinic"
          fill
          sizes="40px"
          className="object-contain p-1"
          priority
        />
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
