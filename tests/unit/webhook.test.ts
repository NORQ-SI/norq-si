import { beforeAll, describe, expect, it, vi } from "vitest";
import Stripe from "stripe";

const SECRET = "whsec_test_secret_for_unit_tests";

describe("stripe webhook route", () => {
  let POST: (req: Request) => Promise<Response>;
  beforeAll(async () => {
    vi.resetModules();
    process.env.STRIPE_SECRET_KEY = "sk_test_dummy_key_for_unit_tests_only";
    process.env.STRIPE_WEBHOOK_SECRET = SECRET;
    await import("./helpers");
    const { freshDb } = await import("./helpers");
    freshDb();
    ({ POST } = await import("@/app/api/stripe/webhook/route"));
  });

  it("rejects requests without a valid signature", async () => {
    const body = JSON.stringify({ id: "evt_1", type: "checkout.session.completed", data: { object: {} } });
    const res = await POST(new Request("http://x/api/stripe/webhook", { method: "POST", body, headers: { "stripe-signature": "t=1,v1=bad" } }));
    expect(res.status).toBe(400);
    const res2 = await POST(new Request("http://x/api/stripe/webhook", { method: "POST", body }));
    expect(res2.status).toBe(400);
  });

  it("accepts a correctly signed event", async () => {
    const body = JSON.stringify({ id: "evt_ok", object: "event", type: "customer.created", data: { object: { id: "cus_1" } } });
    const header = new Stripe("sk_test_x").webhooks.generateTestHeaderString({ payload: body, secret: SECRET });
    const res = await POST(new Request("http://x/api/stripe/webhook", { method: "POST", body, headers: { "stripe-signature": header } }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ received: true, outcome: "ignored" });
  });
});
