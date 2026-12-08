import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { applyVerifiedPayment, markSessionClosed } from "@/lib/payments";
import { features } from "@/lib/env";
import { formatMoney } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/misc";

export const metadata = { title: "Simulated checkout" };

/**
 * DEVELOPMENT ADAPTER for Stripe Checkout. Stands in for the hosted payment
 * page when STRIPE_SECRET_KEY is not set. The "payment" is applied through the
 * same server-side verification path as a real webhook, using the amount
 * stored in the database.
 */
export default async function DevCheckout({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  const payment = await db().findOne("payments", { checkout_session_id: sessionId, provider: "dev_simulated" });
  if (!payment) notFound();
  const project = await db().findOne("projects", { id: payment.project_id });

  async function pay() {
    "use server";
    if (!features.devAdapters) notFound();
    const p = await db().findOne("payments", { checkout_session_id: sessionId, provider: "dev_simulated" });
    if (!p) notFound();
    await applyVerifiedPayment({ sessionId, amountTotal: p.amount_minor, currency: p.currency, paymentStatus: "paid", quoteVersionId: p.quote_version_id, paymentIntentId: null });
    redirect(`/checkout/success?session_id=${encodeURIComponent(sessionId)}`);
  }
  async function cancel() {
    "use server";
    if (!features.devAdapters) notFound();
    await markSessionClosed(sessionId, "cancelled");
    redirect(`/checkout/cancelled?ref=${encodeURIComponent(project?.reference ?? "")}`);
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      <h1 className="text-2xl font-semibold">Simulated checkout</h1>
      <Notice tone="amber" title="No real payment is taken">
        Stripe is not configured, so this page simulates hosted checkout for development and testing.
      </Notice>
      <div className="rounded-xl border border-silver bg-white p-5">
        <p className="text-sm text-slate-muted">{project?.reference}</p>
        <p className="mt-1 text-3xl font-semibold" data-testid="dev-checkout-amount">
          {formatMoney(payment.amount_minor, payment.currency)}
        </p>
        <p className="mt-1 text-sm text-slate-muted">Status: {payment.status}</p>
      </div>
      {payment.status === "open" ? (
        <div className="flex gap-3">
          <form action={pay} className="flex-1">
            <Button type="submit" size="lg" className="w-full">
              Simulate successful payment
            </Button>
          </form>
          <form action={cancel}>
            <Button type="submit" size="lg" variant="secondary">
              Cancel
            </Button>
          </form>
        </div>
      ) : (
        <Notice>This session is {payment.status}.</Notice>
      )}
    </div>
  );
}
