import Image from "next/image";
import { cn } from "@/lib/utils";

interface SuriixLogoProps {
  collapsed?: boolean;
  className?: string;
}

/** Circular S-only brand mark. The dedicated SVG crop prevents wordmark letters from appearing. */
export function SuriixLogo({ className }: SuriixLogoProps) {
  return (
    <span className={cn("relative block h-9 w-9 shrink-0 overflow-hidden rounded-full bg-white ring-1 ring-black/5 sm:h-10 sm:w-10", className)}>
      <Image
        src="/suriix-clinic-app-icon.svg"
        alt="Suriix"
        fill
        sizes="40px"
        className="object-contain"
        priority
      />
    </span>
  );
}
