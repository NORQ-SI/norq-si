import type { Metadata } from "next";
import Link from "next/link";
import { resolveProposalToken } from "@/lib/quotes";
import { paymentsMode } from "@/lib/payments";
import { ProposalView } from "@/components/portal/proposal-view";
import { Notice } from "@/components/ui/misc";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "Your proposal", robots: { index: false, follow: false, nocache: true }, referrer: "no-referrer" };

export default async function ProposalPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const access = await resolveProposalToken(token);
  if (!access.ok) {
    return (
      <div className="mx-auto w-full max-w-lg px-5 py-20 text-center">
        <h1 className="text-2xl font-semibold text-navy">{access.reason === "expired" ? "This proposal link has expired" : "This proposal link is not valid"}</h1>
        <Notice className="mt-6 text-left">For your security, proposal links expire. Sign in with your email to see your projects, or reply to our email and we&apos;ll send a new link.</Notice>
        <Link href="/sign-in" className={buttonClass({ size: "lg", className: "mt-6" })}>
          Sign in
        </Link>
      </div>
    );
  }
  const mode = paymentsMode();
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <ProposalView
        project={access.project}
        version={access.version}
        items={access.items}
        latest={access.latest}
        refObj={{ token }}
        simulatedPayments={mode === "dev_simulated"}
        paymentsEnabled={mode !== "disabled"}
      />
      <p className="mt-6 text-center text-sm text-slate-muted">
        Want to see all your projects?{" "}
        <Link href="/sign-in" className="font-medium text-blue hover:underline">
          Sign in to your workspace
        </Link>
      </p>
    </div>
  );
}
