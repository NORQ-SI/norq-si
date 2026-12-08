import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheck } from "lucide-react";
import { lastSubmittedReference } from "@/lib/projects";
import { getSettings } from "@/lib/settings";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "Project submitted", robots: { index: false, follow: false } };

export default async function SubmissionConfirmed() {
  const [reference, settings] = await Promise.all([lastSubmittedReference(), getSettings()]);
  return (
    <div className="mx-auto w-full max-w-xl px-5 py-16 text-center sm:py-24">
      <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-teal-50">
        <CircleCheck className="size-7 text-teal" aria-hidden />
      </span>
      <h1 className="mt-6 text-3xl font-semibold text-navy sm:text-4xl">Your project is in motion.</h1>
      <p className="mt-4 text-[17px] leading-relaxed text-slate-muted">
        Our team will review your request and prepare a customized proposal outlining the recommended scope, pricing and estimated timeline.
      </p>
      {settings.responseTimeCommitment && <p className="mt-3 text-[15px] text-slate-deep">{settings.responseTimeCommitment}</p>}
      {reference && (
        <div className="mx-auto mt-8 max-w-sm rounded-xl border border-silver bg-white px-5 py-4">
          <p className="text-xs tracking-[0.14em] text-slate-muted uppercase">Project reference</p>
          <p className="mt-1 font-mono text-xl font-medium tracking-wider text-navy" data-testid="project-reference">
            {reference}
          </p>
        </div>
      )}
      <p className="mt-6 text-sm leading-relaxed text-slate-muted">
        We&apos;ve emailed you a confirmation with a secure link to view your project. No payment is required until you accept a proposal.
      </p>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Link href="/dashboard" className={buttonClass({ variant: "navy", size: "lg" })}>
          View my projects
        </Link>
        <Link href="/" className={buttonClass({ variant: "secondary", size: "lg" })}>
          Back to home
        </Link>
      </div>
    </div>
  );
}
