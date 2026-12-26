import Image from "next/image";
import { cn } from "@/lib/utils";

interface SuriixLogoProps {
  collapsed?: boolean;
  className?: string;
}

/** Full Suriix Clinic wordmark in expanded layouts; compact symbol when collapsed. */
export function SuriixLogo({ collapsed = false, className }: SuriixLogoProps) {
  if (collapsed) {
    return (
      <span className={cn("relative block h-9 w-9 shrink-0 overflow-hidden rounded-full bg-white ring-1 ring-black/5 sm:h-10 sm:w-10", className)}>
        <Image
          src="/suriix-clinic-logo.png"
          alt="Suriix Clinic"
          fill
          sizes="40px"
          className="max-w-none"
          style={{ width: "341.333%", height: "227.556%", left: "-22.222%", top: "-53.333%" }}
          priority
        />
      </span>
    );
  }

  return (
    <span className={cn("relative block h-11 w-[184px] shrink-0 overflow-hidden rounded-lg bg-white sm:h-12 sm:w-[196px]", className)}>
      <Image
        src="/suriix-clinic-full-logo.svg"
        alt="Suriix Clinic"
        fill
        sizes="196px"
        className="object-contain"
        priority
      />
    </span>
  );
}
