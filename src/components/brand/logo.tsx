import { cn } from "@/lib/utils";

/** NORQ wordmark: wide-tracked capitals with the signature blue full stop. */
export function Wordmark({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span className={cn("inline-flex items-baseline text-[19px] font-semibold tracking-[0.3em]", inverted ? "text-white" : "text-navy", className)} aria-label="NORQ">
      <span aria-hidden>NORQ</span>
      <span aria-hidden className="-ml-[0.22em] text-blue">.</span>
    </span>
  );
}

/** The "N." brand mark used for the favicon, NORQ Intelligence responses and mobile. */
export function BrandMark({ className, size = 40 }: { className?: string; size?: number }) {
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 items-center justify-center rounded-[10px] bg-navy font-semibold text-white", className)}
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      N<span className="text-[#7d9bff]">.</span>
    </span>
  );
}
