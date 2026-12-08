import { beforeEach, describe, expect, it } from "vitest";
import { freshDb, seedAcceptedQuote } from "./helpers";
import { applyVerifiedPayment, createCheckout, handleStripeEvent, PaymentError } from "@/lib/payments";
import { loadProposal } from "@/lib/quotes";
import type Stripe from "stripe";

let d: ReturnType<typeof freshDb>;
beforeEach(() => {
  d = freshDb();
});

async function openCheckout() {
  const seed = await seedAcceptedQuote();
  const access = await loadProposal(seed.project.id, seed.version.id);
  if (!access.ok) throw new Error("seed failed");
  const { url } = await createCheckout(access);
  const payment = (await d.findMany("payments", { project_id: seed.project.id }))[0];
  return { ...seed, url, payment, access };
}

describe("checkout", () => {
  it("binds the payable amount to the stored, accepted quote version", async () => {
    const { payment, version, url } = await openCheckout();
    expect(url).toContain("/dev/checkout/");
    expect(payment.amount_minor).toBe(version.total_minor);
    expect(payment.currency).toBe("eur");
    expect(payment.quote_version_id).toBe(version.id);
    expect(payment.status).toBe("open");
  });

  it("refuses checkout for a proposal that is not accepted", async () => {
    const seed = await seedAcceptedQuote();
    await d.update("quote_versions", { id: seed.version.id }, { status: "sent" });
    const access = await loadProposal(seed.project.id, seed.version.id);
    if (!access.ok) throw new Error();
    await expect(createCheckout(access)).rejects.toBeInstanceOf(PaymentError);
  });
});

describe("payment verification", () => {
  it("rejects a confirmation whose amount does not match the quote", async () => {
    const { payment, project } = await openCheckout();
    const outcome = await applyVerifiedPayment({ sessionId: payment.checkout_session_id, amountTotal: 100, currency: "eur", paymentStatus: "paid", quoteVersionId: payment.quote_version_id, paymentIntentId: null });
    expect(outcome).toBe("mismatch");
    expect((await d.findOne("projects", { id: project.id }))!.status).not.toBe("paid");
  });

  it("marks paid once, and duplicate confirmations do not create duplicates", async () => {
    const { payment, project } = await openCheckout();
    const ok = { sessionId: payment.checkout_session_id, amountTotal: payment.amount_minor, currency: "eur", paymentStatus: "paid", quoteVersionId: payment.quote_version_id, paymentIntentId: null };
    expect(await applyVerifiedPayment(ok)).toBe("paid");
    expect(await applyVerifiedPayment(ok)).toBe("duplicate");
    const p = (await d.findOne("projects", { id: project.id }))!;
    expect(p.status).toBe("paid");
    expect(p.payment_status).toBe("paid");
    expect(await d.count("payments", { project_id: project.id, status: "paid" })).toBe(1);
    expect(await d.count("project_status_history", { project_id: project.id, to_status: "paid" })).toBe(1);
  });

  it("ignores unpaid sessions (e.g. async methods still processing)", async () => {
    const { payment } = await openCheckout();
    expect(await applyVerifiedPayment({ sessionId: payment.checkout_session_id, amountTotal: payment.amount_minor, currency: "eur", paymentStatus: "unpaid", quoteVersionId: null, paymentIntentId: null })).toBe("ignored");
  });

  it("refuses a second checkout after payment", async () => {
    const { payment, access } = await openCheckout();
    await applyVerifiedPayment({ sessionId: payment.checkout_session_id, amountTotal: payment.amount_minor, currency: "eur", paymentStatus: "paid", quoteVersionId: payment.quote_version_id, paymentIntentId: null });
    const fresh = await loadProposal(access.project.id, access.version.id);
    if (!fresh.ok) throw new Error();
    await expect(createCheckout(fresh)).rejects.toThrow(/already been paid/);
  });

  it("skips replayed webhook events by event id", async () => {
    const { payment } = await openCheckout();
    const event = {
      id: "evt_test_1",
      type: "checkout.session.completed",
      data: { object: { id: payment.checkout_session_id, amount_total: payment.amount_minor, currency: "eur", payment_status: "paid", metadata: { quote_version_id: payment.quote_version_id }, payment_intent: null } },
    } as unknown as Stripe.Event;
    expect(await handleStripeEvent(event)).toBe("paid");
    expect(await handleStripeEvent(event)).toBe("duplicate_event");
    expect(await d.count("processed_events", {})).toBe(1);
  });
});
