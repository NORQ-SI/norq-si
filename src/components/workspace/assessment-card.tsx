import Link from "next/link";
import { ArrowRight, Info, TriangleAlert } from "lucide-react";
import { BrandMark } from "@/components/brand/logo";
import { DevLabel } from "@/components/ui/misc";
import { CATEGORY_LABEL, COMPLEXITY_LABEL, type Assessment } from "@/lib/ai/schema";
import { cn } from "@/lib/utils";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-silver pt-5">
      <h3 className="text-[15px] font-semibold text-navy">{title}</h3>
      <div className="mt-2.5">{children}</div>
    </section>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-1.5 text-[15px] leading-relaxed text-slate-deep">
      {items.map((i) => (
        <li key={i} className="flex gap-3">
          <span className="mt-[9px] size-1.5 shrink-0 rounded-full bg-blue/70" aria-hidden />
          <span>{i}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * NORQ Intelligence assessment. All content is rendered as text (no HTML),
 * so model output cannot inject markup.
 */
export function AssessmentCard({
  assessment: a,
  isSample,
  cta,
  variant = "full",
  label = "Preliminary project assessment",
  className,
}: {
  assessment: Assessment;
  isSample?: boolean;
  cta?: { href?: string; onClick?: () => void; label?: string } | null;
  variant?: "full" | "compact";
  label?: string;
  className?: string;
}) {
  const compact = variant === "compact";
  return (
    <article className={cn("rounded-2xl border border-silver bg-white p-5 shadow-card sm:p-7", className)} aria-label={`${label}: ${a.title}`}>
      <header className="flex items-start gap-3.5">
        <BrandMark size={44} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-navy">NORQ Intelligence</p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-muted">
            <span>{label}</span>
            {isSample && <DevLabel>Development sample · AI not configured</DevLabel>}
          </p>
        </div>
      </header>

      <h2 className="mt-5 text-xl font-semibold text-navy sm:text-[22px]">{a.title}</h2>
      <p className="mt-2.5 text-[16px] leading-relaxed text-slate-deep">{a.summary}</p>

      {!a.eligibleForReview && (
        <div className="mt-5 flex gap-2.5 rounded-lg border border-[#f1dfb5] bg-amber-50 p-3.5 text-sm text-slate-deep">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-ink" aria-hidden />
          <p>This request may fall outside what NORQ can take on. You can still submit it and our team will respond.</p>
        </div>
      )}
      {a.requiresSpecialistReview && (
        <div className="mt-5 flex gap-2.5 rounded-lg border border-[#cdd8fb] bg-blue-50 p-3.5 text-sm text-slate-deep">
          <Info className="mt-0.5 size-4 shrink-0 text-blue" aria-hidden />
          <p>
            Flagged for specialist review{a.specialistReviewReason ? `: ${a.specialistReviewReason}` : "."} Our team will confirm what is possible.
          </p>
        </div>
      )}

      <div className="mt-6 space-y-5">
        <Section title="Proposed solution">
          <p className="mb-3 text-[15px] leading-relaxed text-slate-deep">{a.recommendedSolution}</p>
          <Bullets items={a.solutionComponents} />
        </Section>

        {!compact && (
          <>
            <Section title="Implementation approach">
              <ol className="space-y-1.5 text-[15px] leading-relaxed text-slate-deep">
                {a.implementationApproach.map((s, i) => (
                  <li key={s} className="flex gap-3">
                    <span className="mt-0.5 w-5 shrink-0 font-mono text-xs leading-6 text-slate-muted">0{i + 1}</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
            </Section>
            <Section title="Potential deliverables">
              <Bullets items={a.deliverables} />
            </Section>
            {a.benefits.length > 0 && (
              <Section title="Expected benefits">
                <Bullets items={a.benefits} />
              </Section>
            )}
            {(a.assumptions.length > 0 || a.dependencies.length > 0) && (
              <div className="grid gap-5 border-t border-silver pt-5 sm:grid-cols-2">
                {a.assumptions.length > 0 && (
                  <div>
                    <h3 className="text-[15px] font-semibold text-navy">Assumptions</h3>
                    <div className="mt-2.5">
                      <Bullets items={a.assumptions} />
                    </div>
                  </div>
                )}
                {a.dependencies.length > 0 && (
                  <div>
                    <h3 className="text-[15px] font-semibold text-navy">Dependencies</h3>
                    <div className="mt-2.5">
                      <Bullets items={a.dependencies} />
                    </div>
                  </div>
                )}
              </div>
            )}
            {a.clarificationQuestions.length > 0 && (
              <Section title="Questions that would sharpen the scope">
                <Bullets items={a.clarificationQuestions} />
              </Section>
            )}
          </>
        )}

        <dl className="grid grid-cols-1 gap-x-6 gap-y-3 border-t border-silver pt-5 text-[15px] sm:grid-cols-3">
          <div>
            <dt className="text-sm text-slate-muted">Complexity</dt>
            <dd className="mt-0.5 font-medium text-navy">{COMPLEXITY_LABEL[a.complexity]}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-muted">Category</dt>
            <dd className="mt-0.5 font-medium text-navy">{CATEGORY_LABEL[a.category]}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-muted">Pricing</dt>
            <dd className="mt-0.5 font-medium text-navy">Custom project quote</dd>
          </div>
        </dl>
      </div>

      {cta && (
        <div className="mt-7">
          {cta.href ? (
            <Link href={cta.href} onClick={cta.onClick} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-blue text-base font-medium text-white transition-colors hover:bg-blue-600">
              {cta.label ?? a.ctaLabel} <ArrowRight className="size-[18px]" aria-hidden />
            </Link>
          ) : (
            <button type="button" onClick={cta.onClick} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-blue text-base font-medium text-white transition-colors hover:bg-blue-600">
              {cta.label ?? a.ctaLabel} <ArrowRight className="size-[18px]" aria-hidden />
            </button>
          )}
          <p className="mt-3 text-center text-sm text-slate-muted">Custom quote following professional review. No payment required at this stage.</p>
        </div>
      )}
      <p className="mt-5 text-xs leading-relaxed text-slate-muted">
        Preliminary, AI-generated assessment for discussion only. It is not a quote, a commitment or a guarantee of results or timelines.
      </p>
    </article>
  );
}

export function assessmentToText(a: Assessment) {
  const list = (t: string, items: string[]) => (items.length ? `\n${t}\n${items.map((i) => `• ${i}`).join("\n")}\n` : "");
  return [
    `${a.title}`,
    "NORQ Intelligence · Preliminary project assessment",
    "",
    a.summary,
    "",
    `Objective: ${a.objective}`,
    "",
    "Proposed solution",
    a.recommendedSolution,
    ...a.solutionComponents.map((i) => `• ${i}`),
    list("Implementation approach", a.implementationApproach),
    list("Potential deliverables", a.deliverables),
    list("Assumptions", a.assumptions),
    list("Dependencies", a.dependencies),
    list("Clarification questions", a.clarificationQuestions),
    `Complexity: ${COMPLEXITY_LABEL[a.complexity]}`,
    "Pricing: Custom quote following professional review.",
    "",
    "Preliminary assessment. Not a quote or commitment.",
  ].join("\n");
}
