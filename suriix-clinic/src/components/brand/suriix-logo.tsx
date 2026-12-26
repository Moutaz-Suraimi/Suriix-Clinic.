import Image from "next/image";
import { cn } from "@/lib/utils";

interface SuriixLogoProps {
  collapsed?: boolean;
  className?: string;
}

/** Circular S mark used consistently throughout the clinic app. */
export function SuriixLogo({ className }: SuriixLogoProps) {
  return (
    <span className={cn("relative block h-9 w-9 shrink-0 overflow-hidden rounded-full bg-white ring-1 ring-black/5 sm:h-10 sm:w-10", className)}>
      <Image
        src="/suriix-clinic-logo.png"
        alt="Suriix"
        fill
        sizes="40px"
        className="max-w-none"
        style={{ width: "341.333%", height: "227.556%", left: "-22.222%", top: "-53.333%" }}
        priority
      />
    </span>
  );
}
