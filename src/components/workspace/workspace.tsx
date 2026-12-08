"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, PencilLine, RotateCcw } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { BrandMark } from "@/components/brand/logo";
import { Composer, type ComposerHandle } from "./composer";
import { AssessmentCard, assessmentToText } from "./assessment-card";
import { refinePreviewAction, resetPreviewAction, startPreviewAction } from "@/app/actions/preview";
import { PENDING_PROMPT_KEY } from "@/components/site/hero-composer";
import type { PreviewState } from "@/lib/preview";
import { track } from "@/lib/analytics/client";

function CustomerBubble({ text, label }: { text: string; label?: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] sm:max-w-[75%]">
        {label && <p className="mb-1.5 text-right text-xs text-slate-muted">{label}</p>}
        <div className="rounded-2xl rounded-tr-md bg-navy px-4 py-3 text-[15px] leading-relaxed whitespace-pre-wrap text-white">{text}</div>
      </div>
    </div>
  );
}

function Preparing() {
  return (
    <div className="rounded-2xl border border-silver bg-white p-5 shadow-card sm:p-7" role="status" aria-live="polite">
      <div className="flex items-center gap-3.5">
        <BrandMark size={44} />
        <div>
          <p className="font-semibold text-navy">NORQ Intelligence</p>
          <p className="flex items-center gap-2 text-sm text-slate-muted">
            Preparing your preliminary assessment
            <span className="inline-flex gap-1" aria-hidden>
              <span className="size-1 rounded-full bg-blue animate-pulse-soft" />
              <span className="size-1 rounded-full bg-blue animate-pulse-soft [animation-delay:0.2s]" />
              <span className="size-1 rounded-full bg-blue animate-pulse-soft [animation-delay:0.4s]" />
            </span>
          </p>
        </div>
      </div>
      <div className="mt-6 space-y-3" aria-hidden>
        <div className="h-5 w-2/3 rounded bg-silver-soft" />
        <div className="h-3.5 w-full rounded bg-silver-soft" />
        <div className="h-3.5 w-11/12 rounded bg-silver-soft" />
        <div className="h-3.5 w-4/5 rounded bg-silver-soft" />
      </div>
    </div>
  );
}

export function Workspace({ initial, maxChars }: { initial: PreviewState | null; maxChars: number }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [state, setState] = useState<PreviewState | null>(initial);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [, startTransition] = useTransition();
  const refineRef = useRef<ComposerHandle>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const run = async (text: string, kind: "start" | "refine") => {
    setError(null);
    setPending(text);
    const res = kind === "start" ? await startPreviewAction(text) : await refinePreviewAction(text);
    setPending(null);
    if (res.ok) {
      setState(res.state);
      startTransition(() => router.refresh());
    } else {
      setError(res.error);
    }
  };

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const params = new URLSearchParams(window.location.search);
    const prompt = params.get("new") ? sessionStorage.getItem(PENDING_PROMPT_KEY) : null;
    if (prompt) {
      sessionStorage.removeItem(PENDING_PROMPT_KEY);
      window.history.replaceState(null, "", "/workspace");
      setTimeout(() => void run(prompt, "start"), 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "end" });
  }, [state, pending, reduce]);

  const latestIndex = state ? state.turns.map((t) => t.role).lastIndexOf("norq") : -1;
  const latest = state?.assessment ?? null;
  const empty = !state && !pending;

  const copy = async () => {
    if (!latest) return;
    await navigator.clipboard.writeText(assessmentToText(latest));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const reset = async () => {
    await resetPreviewAction();
    setState(null);
    router.push("/#start");
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 sm:px-6">
      <h1 className="sr-only">Project assessment workspace</h1>
      <div className="flex-1 space-y-6 pt-6 pb-8 sm:pt-10">
        {empty && (
          <div className="py-16 text-center">
            <p className="text-2xl font-semibold text-navy">What would you like to accomplish?</p>
            <p className="mt-2 text-slate-muted">Describe your objective and NORQ Intelligence will prepare a complimentary preliminary assessment.</p>
          </div>
        )}

        {state?.turns.map((t, i) =>
          t.role === "customer" ? (
            <CustomerBubble key={i} text={t.text ?? ""} label={i === 0 ? "Your request" : "Refinement"} />
          ) : t.assessment ? (
            <motion.div key={i} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}>
              {i === latestIndex ? (
                <>
                  <AssessmentCard
                    assessment={t.assessment}
                    isSample={state.isSample}
                    cta={{ href: "/submit-project", onClick: () => track("execution_cta_clicked", { cta: t.assessment!.ctaLabel, category: t.assessment!.category }) }}
                  />
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <button type="button" onClick={copy} className="inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm text-slate-deep hover:bg-silver-soft">
                      {copied ? <Check className="size-4 text-teal" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                      {copied ? "Copied" : "Copy assessment"}
                    </button>
                    {state.refinementsLeft > 0 && (
                      <button type="button" onClick={() => refineRef.current?.focus()} className="inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm text-slate-deep hover:bg-silver-soft">
                        <PencilLine className="size-4" aria-hidden /> Refine or add details
                      </button>
                    )}
                    <button type="button" onClick={reset} className="inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm text-slate-deep hover:bg-silver-soft">
                      <RotateCcw className="size-4" aria-hidden /> Start a new request
                    </button>
                  </div>
                </>
              ) : (
                <details className="rounded-xl border border-silver bg-white/70 px-5 py-3.5">
                  <summary className="cursor-pointer text-sm text-slate-muted">
                    Earlier assessment · <span className="text-slate-deep">{t.assessment.title}</span>
                  </summary>
                  <AssessmentCard assessment={t.assessment} isSample={state.isSample} variant="compact" className="mt-3 border-0 p-0 shadow-none sm:p-0" />
                </details>
              )}
            </motion.div>
          ) : null,
        )}

        {pending && (
          <>
            <CustomerBubble text={pending} label={state ? "Refinement" : "Your request"} />
            <Preparing />
          </>
        )}

        {error && (
          <div role="alert" className="rounded-xl border border-[#f5c7c3] bg-red-50 px-4 py-3 text-sm text-slate-deep">
            <p>{error}</p>
            {!state && (
              <button type="button" className="mt-2 font-medium text-blue hover:underline" onClick={() => router.push("/submit-project")}>
                Submit my request for professional review instead
              </button>
            )}
          </div>
        )}
        {state?.redacted && (
          <p className="text-xs text-slate-muted">For your protection, something that looked like a key, password or card number was removed from your message.</p>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="sticky bottom-0 -mx-4 bg-gradient-to-t from-cloud via-cloud to-cloud/0 px-4 pt-6 pb-4 sm:-mx-6 sm:px-6 sm:pb-6">
        {state ? (
          state.refinementsLeft > 0 ? (
            <>
              <Composer
                ref={refineRef}
                size="compact"
                maxChars={maxChars}
                minChars={4}
                placeholder="Refine the request or add details…"
                submitLabel="Refine"
                busy={Boolean(pending)}
                busyLabel="Refining…"
                label="Refine your request"
                onSubmit={(v) => run(v, "refine")}
              />
              <p className="mt-2 text-center text-xs text-slate-muted">
                {state.refinementsLeft} {state.refinementsLeft === 1 ? "refinement" : "refinements"} left in this preview · Please don&apos;t share passwords or financial details.
              </p>
            </>
          ) : (
            <p className="rounded-xl border border-silver bg-white px-4 py-3 text-center text-sm text-slate-muted">
              You&apos;ve used the refinements for this preview. Submit your request and our team will take it from here.
            </p>
          )
        ) : (
          <Composer size="compact" maxChars={maxChars} busy={Boolean(pending)} busyLabel="Preparing…" submitLabel="Explore" onSubmit={(v) => run(v, "start")} />
        )}
      </div>
    </div>
  );
}
