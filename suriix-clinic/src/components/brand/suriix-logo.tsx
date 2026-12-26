import Image from "next/image";
import { cn } from "@/lib/utils";

interface SuriixLogoProps {
  collapsed?: boolean;
  className?: string;
}

/** Circular Suriix Clinic brand mark with a matching wordmark. */
export function SuriixLogo({ collapsed = false, className }: SuriixLogoProps) {
  return (
    <div className={cn("flex items-center gap-3 select-none", className)}>
      <span className="relative block h-9 w-9 shrink-0 overflow-hidden rounded-full bg-white ring-1 ring-black/5 sm:h-10 sm:w-10">
        <Image
          src="/suriix-clinic-logo.png"
          alt="Suriix Clinic"
          fill
          sizes="40px"
          className="max-w-none object-cover object-left"
          style={{ width: "300%", height: "200%", left: 0, top: "-22%" }}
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
