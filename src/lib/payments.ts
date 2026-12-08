import "server-only";
import Stripe from "stripe";
import { randomBytes } from "node:crypto";
import { db, UniqueViolation } from "@/lib/db";
import { env, features, isProduction } from "@/lib/env";
import { audit } from "@/lib/audit";
import { log } from "@/lib/log";
import { sendEmail, teamRecipients } from "@/lib/email/send";
import { paymentConfirmationEmail, teamPaymentEmail } from "@/lib/email/templates";
import { changeProjectStatus, createAccessLink } from "@/lib/projects";
import { proposalState, type ProposalAccess } from "@/lib/quotes";
import { trackServer } from "@/lib/analytics/server";
import { formatMoney } from "@/lib/utils";

export class PaymentError extends Error {}

let stripeClient: Stripe | null = null;
export function stripe(): Stripe {
  if (!features.stripe) throw new PaymentError("Payments are not configured.");
  const key = env.stripe.secretKey!;
  if ((key.startsWith("sk_live") || key.startsWith("rk_live")) && !env.stripe.allowLive) {
    throw new PaymentError("Live Stripe keys are blocked until STRIPE_ALLOW_LIVE_MODE is set by the owner.");
  }
  stripeClient ??= new Stripe(key, { maxNetworkRetries: 2, appInfo: { name: "norq.si" } });
  return stripeClient;
}

export const paymentsMode = (): "stripe" | "dev_simulated" | "disabled" =>
  features.stripe ? "stripe" : !isProduction ? "dev_simulated" : "disabled";

/**
 * Create a hosted checkout for an ACCEPTED quote version. The amount, currency
 * and description come exclusively from the database record; nothing payable
 * is read from the request.
 */
export async function createCheckout(access: Extract<ProposalAccess, { ok: true }>): Promise<{ url: string }> {
  const { project, version } = access;
  if (proposalState(version, access.latest) !== "accepted") throw new PaymentError("Please accept the current proposal before paying.");
  if (project.payment_status === "paid") throw new PaymentError("This project has already been paid.");
  const already = await db().findOne("payments", { quote_version_id: version.id, status: "paid" });
  if (already) throw new PaymentError("This proposal has already been paid.");
  const mode = paymentsMode();
  if (mode === "disabled") throw new PaymentError("Online payment is not available yet. Our team will contact you.");

  // Close any still-open sessions for this version so only one can complete.
  const open = await db().findMany("payments", { quote_version_id: version.id, status: "open" });
  for (const p of open) {
    if (p.provider === "stripe") {
      try {
        await stripe().checkout.sessions.expire(p.checkout_session_id);
      } catch (e) {
        log.warn("could not expire previous checkout session", e);
      }
    }
    await db().update("payments", { id: p.id, status: "open" }, { status: "expired" });
  }

  const metadata = { project_id: project.id, quote_version_id: version.id, project_reference: project.reference };
  let sessionId: string;
  let url: string;
  if (mode === "stripe") {
    const session = await stripe().checkout.sessions.create(
      {
        mode: "payment",
        customer_email: project.customer_email,
        client_reference_id: project.id,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: version.currency,
              unit_amount: version.total_minor,
              product_data: { name: `${version.title} · ${project.reference}`, description: `Proposal version ${version.version}` },
            },
          },
        ],
        metadata,
        payment_intent_data: { metadata },
        expires_at: Math.floor(Date.now() / 1000) + Math.max(30, Math.min(1440, env.stripe.sessionExpiryMinutes)) * 60,
        success_url: `${env.appUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${env.appUrl}/checkout/cancelled?ref=${encodeURIComponent(project.reference)}`,
      },
      { idempotencyKey: `norq-checkout-${version.id}-${randomBytes(6).toString("hex")}` },
    );
    if (!session.url) throw new PaymentError("Checkout could not be started.");
    sessionId = session.id;
    url = session.url;
  } else {
    sessionId = `devcs_${randomBytes(16).toString("hex")}`;
    url = `${env.appUrl}/dev/checkout/${sessionId}`;
  }

  await db().insert("payments", {
    project_id: project.id,
    quote_version_id: version.id,
    provider: mode,
    checkout_session_id: sessionId,
    payment_intent_id: null,
    amount_minor: version.total_minor,
    currency: version.currency,
    status: "open",
    receipt_url: null,
    customer_email: project.customer_email,
    paid_at: null,
  });
  await db().update("projects", { id: project.id }, { payment_status: "pending" });
  await audit(null, "payment.checkout_created", "payment", sessionId, { project: project.reference, provider: mode });
  await trackServer("checkout_initiated", { currency: version.currency });
  return { url };
}

export interface VerifiedPayment {
  sessionId: string;
  amountTotal: number | null;
  currency: string | null;
  paymentStatus: string;
  quoteVersionId: string | null;
  paymentIntentId: string | null;
}

export type ProcessOutcome = "paid" | "duplicate" | "ignored" | "mismatch" | "unknown_session";

/**
 * Apply an AUTHORITATIVE payment confirmation (a verified Stripe webhook, or
 * the dev simulator). Idempotent: the conditional open->paid transition and the
 * unique "one paid payment per version" index make replays harmless.
 */
export async function applyVerifiedPayment(v: VerifiedPayment): Promise<ProcessOutcome> {
  const payment = await db().findOne("payments", { checkout_session_id: v.sessionId });
  if (!payment) return "unknown_session";
  if (payment.status === "paid") return "duplicate";
  if (v.paymentStatus !== "paid") return "ignored";
  if (v.amountTotal !== payment.amount_minor || v.currency?.toLowerCase() !== payment.currency || (v.quoteVersionId && v.quoteVersionId !== payment.quote_version_id)) {
    log.error("payment verification mismatch", { session: v.sessionId });
    await audit(null, "payment.mismatch", "payment", payment.id, { expected: payment.amount_minor, got: v.amountTotal });
    return "mismatch";
  }

  let receiptUrl: string | null = null;
  if (payment.provider === "stripe" && v.paymentIntentId) {
    try {
      const pi = await stripe().paymentIntents.retrieve(v.paymentIntentId, { expand: ["latest_charge"] });
      const charge = pi.latest_charge as { receipt_url?: string | null } | string | null;
      receiptUrl = typeof charge === "object" && charge ? (charge.receipt_url ?? null) : null;
    } catch (e) {
      log.warn("receipt lookup failed", e);
    }
  }

  let updated;
  try {
    [updated] = await db().update(
      "payments",
      { id: payment.id, status: payment.status },
      { status: "paid", paid_at: new Date().toISOString(), payment_intent_id: v.paymentIntentId, receipt_url: receiptUrl },
    );
  } catch (e) {
    if (e instanceof UniqueViolation) return "duplicate"; // another session for the same version already paid
    throw e;
  }
  if (!updated) return "duplicate";

  const project = (await db().findOne("projects", { id: payment.project_id }))!;
  await db().update("projects", { id: project.id }, { payment_status: "paid" });
  await changeProjectStatus({ ...project, payment_status: "paid" }, "paid", null, { note: "Payment verified" });
  await audit(null, "payment.verified", "payment", payment.id, { project: project.reference, amount_minor: payment.amount_minor, currency: payment.currency });
  const amount = formatMoney(payment.amount_minor, payment.currency);
  const url = await createAccessLink(project.customer_email, `/dashboard/projects/${project.id}`);
  await sendEmail({ to: project.customer_email, projectId: project.id, template: "payment_confirmation", ...paymentConfirmationEmail({ name: project.customer_name, reference: project.reference, amount, url }) });
  if (teamRecipients().length)
    await sendEmail({ to: teamRecipients(), projectId: project.id, template: "team_payment", ...teamPaymentEmail({ reference: project.reference, amount, url: `${env.appUrl}/admin/projects/${project.id}` }) });
  await trackServer("payment_verified", { currency: payment.currency });
  return "paid";
}

export async function markSessionClosed(sessionId: string, status: "failed" | "expired" | "cancelled") {
  const payment = await db().findOne("payments", { checkout_session_id: sessionId });
  if (!payment || payment.status !== "open") return;
  await db().update("payments", { id: payment.id, status: "open" }, { status });
  const stillOpen = await db().count("payments", { project_id: payment.project_id, status: "open" });
  const project = await db().findOne("projects", { id: payment.project_id });
  if (project && project.payment_status === "pending" && stillOpen === 0)
    await db().update("projects", { id: project.id }, { payment_status: status === "failed" ? "failed" : "none" });
}

/** Records the event id first: a replayed event id is acknowledged and skipped. */
export async function handleStripeEvent(event: Stripe.Event): Promise<string> {
  try {
    await db().insert("processed_events", { id: event.id, provider: "stripe", type: event.type });
  } catch (e) {
    if (e instanceof UniqueViolation) return "duplicate_event";
    throw e;
  }
  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const s = event.data.object;
        return await applyVerifiedPayment({
          sessionId: s.id,
          amountTotal: s.amount_total,
          currency: s.currency,
          paymentStatus: s.payment_status,
          quoteVersionId: s.metadata?.quote_version_id ?? null,
          paymentIntentId: typeof s.payment_intent === "string" ? s.payment_intent : (s.payment_intent?.id ?? null),
        });
      }
      case "checkout.session.async_payment_failed":
        await markSessionClosed(event.data.object.id, "failed");
        return "failed";
      case "checkout.session.expired":
        await markSessionClosed(event.data.object.id, "expired");
        return "expired";
      default:
        return "ignored";
    }
  } catch (e) {
    // Let Stripe retry: forget the event id if processing failed.
    await db().remove("processed_events", { id: event.id });
    throw e;
  }
}
