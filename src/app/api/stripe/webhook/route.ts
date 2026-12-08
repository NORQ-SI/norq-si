import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { env, features } from "@/lib/env";
import { handleStripeEvent, stripe } from "@/lib/payments";
import { log } from "@/lib/log";

/**
 * Stripe webhook. The raw body is verified against STRIPE_WEBHOOK_SECRET
 * before anything is processed. This is the ONLY path (besides the dev
 * simulator) that can mark a payment as paid.
 */
export async function POST(req: Request) {
  if (!features.stripe) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  const signature = req.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "missing_signature" }, { status: 400 });
  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(body, signature, env.stripe.webhookSecret!);
  } catch {
    log.warn("stripe webhook signature verification failed");
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 });
  }
  try {
    const outcome = await handleStripeEvent(event);
    return NextResponse.json({ received: true, outcome });
  } catch (e) {
    log.error("stripe webhook processing failed", e);
    return NextResponse.json({ error: "processing_failed" }, { status: 500 });
  }
}
