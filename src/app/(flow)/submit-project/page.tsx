import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SubmitForm } from "@/components/workspace/submit-form";
import { getPreviewState } from "@/lib/preview";
import { getSettings } from "@/lib/settings";
import { getCurrentUser } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { COMPLEXITY_LABEL } from "@/lib/ai/schema";
import { DevLabel, Eyebrow } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Submit your project", robots: { index: false, follow: false } };

export default async function SubmitProjectPage() {
  const [preview, settings, user] = await Promise.all([getPreviewState(), getSettings(), getCurrentUser()]);
  const a = preview?.assessment ?? null;
  const prompt = preview?.turns.find((t) => t.role === "customer")?.text;
  const refinements = (preview?.turns.filter((t) => t.role === "customer").length ?? 1) - 1;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      {preview && (
        <Link href="/workspace" className="mb-6 inline-flex items-center gap-1.5 text-sm text-slate-muted hover:text-navy">
          <ArrowLeft className="size-4" aria-hidden /> Back to assessment
        </Link>
      )}
      <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
        <div>
          <Eyebrow>Professional execution</Eyebrow>
          <h1 className="mt-3 text-3xl font-semibold text-navy">Submit your project for review</h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-slate-muted">
            Our team will review your request and prepare a customized proposal outlining the recommended scope, pricing and estimated timeline.
          </p>
          <div className="mt-8">
            <SubmitForm needsPrompt={!preview} budgetRanges={settings.budgetRanges} maxChars={env.ai.maxPromptChars} defaults={user ? { email: user.email, name: user.name ?? undefined } : undefined} />
          </div>
        </div>
        {preview && a && (
          <aside aria-label="Your request" className="h-fit rounded-2xl border border-silver bg-white p-5 lg:sticky lg:top-24">
            <p className="text-xs font-medium tracking-[0.14em] text-slate-muted uppercase">Carried forward</p>
            <p className="mt-3 font-semibold text-navy">{a.title}</p>
            {preview.isSample && (
              <div className="mt-2">
                <DevLabel>Development sample</DevLabel>
              </div>
            )}
            <p className="mt-3 line-clamp-6 text-sm leading-relaxed whitespace-pre-wrap text-slate-deep">{prompt}</p>
            <dl className="mt-4 space-y-3 border-t border-silver pt-4 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-muted">Complexity</dt>
                <dd className="font-medium text-navy">{COMPLEXITY_LABEL[a.complexity]}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-muted">Refinements</dt>
                <dd className="font-medium text-navy">{refinements}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-muted">Pricing</dt>
                <dd className="font-medium text-navy">Custom quote</dd>
              </div>
            </dl>
            <div className="mt-4 border-t border-silver pt-4">
              <p className="text-sm font-medium text-navy">Suggested deliverables</p>
              <ul className="mt-2 space-y-1 text-sm text-slate-deep">
                {a.deliverables.map((d) => (
                  <li key={d}>· {d}</li>
                ))}
              </ul>
            </div>
            <p className="mt-4 text-xs text-slate-muted">Your original request, the assessment and your refinements are included automatically.</p>
          </aside>
        )}
      </div>
    </div>
  );
}
