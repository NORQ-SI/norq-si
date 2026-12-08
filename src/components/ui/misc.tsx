import { cn } from "@/lib/utils";
import type { HTMLAttributes, ReactNode } from "react";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-xl border border-silver bg-white shadow-card", className)} {...props} />;
}

const tones = {
  neutral: "bg-silver-soft text-slate-deep",
  blue: "bg-blue-50 text-blue",
  teal: "bg-teal-50 text-teal",
  amber: "bg-amber-50 text-amber-ink",
  red: "bg-red-50 text-red-ink",
  navy: "bg-navy text-white",
} as const;

export function Badge({ tone = "neutral", className, children }: { tone?: keyof typeof tones; className?: string; children: ReactNode }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap", tones[tone], className)}>{children}</span>;
}

export function Eyebrow({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={cn("text-xs font-medium tracking-[0.16em] text-blue uppercase", className)}>{children}</p>;
}

export function Notice({ tone = "neutral", title, children, className }: { tone?: "neutral" | "amber" | "red" | "teal" | "blue"; title?: ReactNode; children?: ReactNode; className?: string }) {
  const t = { neutral: "border-silver bg-white", amber: "border-[#f1dfb5] bg-amber-50", red: "border-[#f5c7c3] bg-red-50", teal: "border-[#bfe3dd] bg-teal-50", blue: "border-[#cdd8fb] bg-blue-50" }[tone];
  return (
    <div role={tone === "red" ? "alert" : "status"} className={cn("rounded-lg border px-4 py-3 text-sm leading-relaxed text-slate-deep", t, className)}>
      {title && <p className="font-medium text-navy">{title}</p>}
      {children && <div className={title ? "mt-0.5" : ""}>{children}</div>}
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h1 className="text-2xl font-semibold text-navy sm:text-[28px]">{title}</h1>
        {description && <p className="max-w-2xl text-[15px] leading-relaxed text-slate-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-silver bg-white/60 px-6 py-12 text-center">
      <p className="font-medium text-navy">{title}</p>
      {children && <div className="mt-1 text-sm text-slate-muted">{children}</div>}
    </div>
  );
}

export function DevLabel({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-amber-ink/40 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-amber-ink uppercase">
      {children}
    </span>
  );
}
