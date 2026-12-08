import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheck, Clock } from "lucide-react";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/utils";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "Payment", robots: { index: false, follow: false } };

/**
 * The redirect from checkout is NOT proof of payment. This page only reports
 * what the server has verified (via webhook); otherwise it says it is waiting.
 */
export default async function CheckoutSuccess({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { session_id } = await searchParams;
  const payment = session_id && session_id.length < 200 ? await db().findOne("payments", { checkout_session_id: session_id }) : null;
  const project = payment ? await db().findOne("projects", { id: payment.project_id }) : null;
  const verified = payment?.status === "paid";
  return (
    <div className="mx-auto w-full max-w-lg px-5 py-20 text-center">
      {verified ? (
        <>
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-teal-50">
            <CircleCheck className="size-7 text-teal" aria-hidden />
          </span>
          <h1 className="mt-6 text-3xl font-semibold text-navy">Payment confirmed</h1>
          <p className="mt-3 text-[17px] text-slate-muted">
            We&apos;ve verified your payment of {formatMoney(payment!.amount_minor, payment!.currency)} for {project?.reference}. Your project is scheduled for execution.
          </p>
        </>
      ) : (
        <>
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-blue-50">
            <Clock className="size-7 text-blue" aria-hidden />
          </span>
          <h1 className="mt-6 text-3xl font-semibold text-navy">Confirming your payment</h1>
          <p className="mt-3 text-[17px] text-slate-muted">Thank you. We&apos;re waiting for confirmation from our payment provider. This usually takes a few seconds, and we&apos;ll email you once it&apos;s verified.</p>
          <meta httpEquiv="refresh" content="5" />
        </>
      )}
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Link href={project ? `/dashboard/projects/${project.id}` : "/dashboard"} className={buttonClass({ variant: "navy", size: "lg" })}>
          View my project
        </Link>
      </div>
    </div>
  );
}
