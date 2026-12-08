import Link from "next/link";
import { ArrowRight, Check, CircleCheck, Layers, Lock, MessageCircle, ShieldCheck, SlidersHorizontal, X } from "lucide-react";
import { categories, faq, steps, why } from "@/lib/site";
import { buttonClass } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/misc";

export function TrustLine() {
  const items = [
    { icon: ShieldCheck, label: "Human-reviewed projects" },
    { icon: SlidersHorizontal, label: "Custom solutions" },
    { icon: Lock, label: "Secure checkout" },
    { icon: CircleCheck, label: "Clear project scopes" },
  ];
  return (
    <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-slate-muted">
      {items.map(({ icon: Icon, label }) => (
        <li key={label} className="inline-flex items-center gap-1.5">
          <Icon className="size-4" aria-hidden />
          {label}
        </li>
      ))}
    </ul>
  );
}

export function OutcomesBand() {
  const items = [
    { icon: MessageCircle, title: "Describe", body: "Explain what you need, in plain language." },
    { icon: Layers, title: "Define", body: "We shape it into a clear scope and proposal." },
    { icon: CircleCheck, title: "Execute", body: "Our team delivers the finished outcome." },
  ];
  return (
    <section aria-labelledby="outcomes-title" className="bg-navy text-white">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 id="outcomes-title" className="text-3xl font-semibold sm:text-4xl">
            Beyond answers. Actual outcomes.
          </h2>
          <p className="mt-4 text-lg text-[#b8c4d6]">You define the objective. We handle the execution.</p>
        </div>
        <ol className="mt-14 grid gap-10 sm:grid-cols-3 sm:gap-6">
          {items.map(({ icon: Icon, title, body }, i) => (
            <li key={title} className="flex flex-col items-center text-center">
              <span className="flex size-12 items-center justify-center rounded-full border border-white/12 bg-white/[0.04]">
                <Icon className="size-[22px] text-[#8ea8ff]" aria-hidden />
              </span>
              <p className="mt-5 text-lg font-medium">
                <span className="sr-only">Step {i + 1}: </span>
                {title}
              </p>
              <p className="mt-1.5 max-w-[16rem] text-[15px] leading-relaxed text-[#b8c4d6]">{body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function HowItWorks({ headingLevel = 2 }: { headingLevel?: 1 | 2 }) {
  const H = headingLevel === 1 ? "h1" : "h2";
  return (
    <section id="how-it-works" aria-labelledby="how-title" className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
      <div className="max-w-2xl">
        <Eyebrow>How NORQ works</Eyebrow>
        <H id="how-title" className="mt-3 text-3xl font-semibold sm:text-4xl">
          From prompt to reality, with people accountable at every step.
        </H>
        <p className="mt-4 text-lg leading-relaxed text-slate-muted">A clear process from request to delivery. You only pay once you have agreed to a scope and price.</p>
      </div>
      <ol className="mt-14 grid gap-px overflow-hidden rounded-xl border border-silver bg-silver sm:grid-cols-2 lg:grid-cols-5">
        {steps.map((s, i) => (
          <li key={s.title} className="bg-white p-6">
            <p className="font-mono text-xs text-slate-muted">0{i + 1}</p>
            <p className="mt-6 text-lg font-medium text-navy">{s.title}</p>
            <p className="mt-2 text-[15px] leading-relaxed text-slate-muted">{s.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Solutions({ headingLevel = 2 }: { headingLevel?: 1 | 2 }) {
  const H = headingLevel === 1 ? "h1" : "h2";
  return (
    <section id="solutions" aria-labelledby="solutions-title" className="border-y border-silver bg-white">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <div className="max-w-2xl">
          <Eyebrow>What NORQ can accomplish</Eyebrow>
          <H id="solutions-title" className="mt-3 text-3xl font-semibold sm:text-4xl">
            If you can describe it, we can scope it.
          </H>
        </div>
        <ul className="mt-14 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((c) => (
            <li key={c.key} className="border-t border-silver pt-5">
              <p className="font-medium text-navy">{c.title}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-slate-muted">{c.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Comparison() {
  const rows = [
    ["Gives you answers and suggestions", "Delivers completed, working outcomes"],
    ["You implement, test and maintain it", "Our team implements and hands it over"],
    ["Generic responses for everyone", "Scoped to your objective and constraints"],
    ["No accountability for the result", "Human-reviewed scope, timeline and deliverables"],
  ];
  return (
    <section aria-labelledby="compare-title" className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
      <div className="max-w-2xl">
        <Eyebrow>NORQ versus conventional AI tools</Eyebrow>
        <h2 id="compare-title" className="mt-3 text-3xl font-semibold sm:text-4xl">
          AI tools assist. NORQ executes.
        </h2>
        <p className="mt-4 text-lg leading-relaxed text-slate-muted">Conventional AI tools help you think. NORQ is for when you want the work done, managed by professionals.</p>
      </div>
      <div className="mt-12 overflow-hidden rounded-xl border border-silver bg-white">
        <table className="w-full text-left text-[15px]">
          <caption className="sr-only">Comparison of conventional AI tools and NORQ</caption>
          <thead>
            <tr className="border-b border-silver bg-cloud text-sm">
              <th scope="col" className="w-1/2 px-5 py-4 font-medium text-slate-muted">Conventional AI tools</th>
              <th scope="col" className="w-1/2 px-5 py-4 font-medium text-navy">NORQ</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([a, b]) => (
              <tr key={a} className="border-b border-silver-soft last:border-0">
                <td className="px-5 py-4 align-top text-slate-muted">
                  <span className="flex gap-2.5">
                    <X className="mt-0.5 size-4 shrink-0 text-slate-muted/70" aria-hidden />
                    {a}
                  </span>
                </td>
                <td className="px-5 py-4 align-top text-navy">
                  <span className="flex gap-2.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-teal" aria-hidden />
                    {b}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function WhyNorq() {
  return (
    <section aria-labelledby="why-title" className="border-y border-silver bg-white">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1fr_1.5fr]">
        <div>
          <Eyebrow>Why NORQ</Eyebrow>
          <h2 id="why-title" className="mt-3 text-3xl font-semibold sm:text-4xl">
            Intelligence, without the complexity.
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-slate-muted">You should only need to explain what you want accomplished. The rest is our responsibility.</p>
        </div>
        <dl className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
          {why.map((w) => (
            <div key={w.title}>
              <dt className="font-medium text-navy">{w.title}</dt>
              <dd className="mt-1.5 text-[15px] leading-relaxed text-slate-muted">{w.body}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function FaqList({ limit, headingLevel = 2 }: { limit?: number; headingLevel?: 1 | 2 }) {
  const H = headingLevel === 1 ? "h1" : "h2";
  const items = limit ? faq.slice(0, limit) : faq;
  return (
    <section id="faq" aria-labelledby="faq-title" className="mx-auto max-w-3xl px-5 py-20 sm:px-8 sm:py-28">
      <Eyebrow>FAQ</Eyebrow>
      <H id="faq-title" className="mt-3 text-3xl font-semibold sm:text-4xl">
        Questions, answered plainly.
      </H>
      <div className="mt-10 divide-y divide-silver border-y border-silver">
        {items.map((f) => (
          <details key={f.q} className="group py-1">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-md py-4 text-left text-[17px] font-medium text-navy [&::-webkit-details-marker]:hidden">
              {f.q}
              <span className="relative size-4 shrink-0" aria-hidden>
                <span className="absolute inset-x-0 top-1/2 h-px bg-slate-muted" />
                <span className="absolute inset-y-0 left-1/2 w-px bg-slate-muted transition-transform group-open:scale-y-0" />
              </span>
            </summary>
            <p className="pb-5 text-[15px] leading-relaxed text-slate-muted">{f.a}</p>
          </details>
        ))}
      </div>
      {limit && (
        <Link href="/faq" className="mt-6 inline-flex items-center gap-1.5 text-[15px] font-medium text-blue hover:underline">
          All questions <ArrowRight className="size-4" aria-hidden />
        </Link>
      )}
    </section>
  );
}

export function FinalCta() {
  return (
    <section aria-labelledby="final-title" className="px-5 pb-20 sm:px-8 sm:pb-28">
      <div className="atmosphere mx-auto max-w-6xl overflow-hidden rounded-[28px] border border-silver px-6 py-16 text-center sm:py-20">
        <h2 id="final-title" className="text-3xl font-semibold sm:text-[40px]">
          Your next project starts with a prompt.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-lg text-slate-muted">Describe it now. Your preliminary assessment is complimentary.</p>
        <Link href="/#start" className={buttonClass({ size: "xl", className: "mt-8" })}>
          Start with a prompt <ArrowRight className="size-[18px]" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
