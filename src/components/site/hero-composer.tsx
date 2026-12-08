"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, BarChart3, Bot, Compass, Globe, Plug, Workflow } from "lucide-react";
import { Composer, type ComposerHandle } from "@/components/workspace/composer";
import { suggestions } from "@/lib/site";
import { track } from "@/lib/analytics/client";

const ICONS = { globe: Globe, workflow: Workflow, bot: Bot, chart: BarChart3, compass: Compass, plug: Plug } as const;
export const PENDING_PROMPT_KEY = "norq:pending-prompt";

export function HeroComposer({ maxChars, attachmentsEnabled }: { maxChars: number; attachmentsEnabled: boolean }) {
  const router = useRouter();
  const ref = useRef<ComposerHandle>(null);
  const [busy, setBusy] = useState(false);

  return (
    <div className="space-y-7">
      <Composer
        ref={ref}
        maxChars={maxChars}
        busy={busy}
        busyLabel="Opening workspace…"
        attachmentsEnabled={attachmentsEnabled}
        describedBy="privacy-note"
        onSubmit={(value) => {
          setBusy(true);
          sessionStorage.setItem(PENDING_PROMPT_KEY, value);
          router.push("/workspace?new=1");
        }}
      />
      <div>
        <p className="mb-3 text-center text-sm text-slate-muted">Not sure where to start? Explore a possibility.</p>
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {suggestions.map((s) => {
            const Icon = ICONS[s.icon];
            return (
              <li key={s.label}>
                <button
                  type="button"
                  onClick={() => {
                    ref.current?.setValue(s.prompt);
                    track("suggestion_selected", { source: s.icon });
                  }}
                  className="group flex h-14 w-full items-center gap-3 rounded-xl border border-silver bg-white px-4 text-left text-[15px] text-navy transition-[border-color,box-shadow,transform] duration-150 hover:-translate-y-px hover:border-[#c6d3ea] hover:shadow-lift"
                >
                  <Icon className="size-[18px] shrink-0 text-blue" aria-hidden />
                  <span className="flex-1 truncate">{s.label}</span>
                  <ArrowUpRight className="size-4 shrink-0 text-slate-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
