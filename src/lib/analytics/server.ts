import "server-only";
import { env } from "@/lib/env";
import { log } from "@/lib/log";

/**
 * Privacy-conscious server-side event tracking (optional).
 * Only allowlisted, non-identifying properties are ever sent: never prompts,
 * contact details, files or amounts tied to a person.
 */
export const EVENTS = [
  "prompt_submitted",
  "preview_generated",
  "preview_refined",
  "execution_cta_clicked",
  "project_submitted",
  "quote_sent",
  "quote_accepted",
  "checkout_initiated",
  "payment_verified",
  "project_completed",
] as const;
export type AnalyticsEvent = (typeof EVENTS)[number];

const ALLOWED_PROPS = new Set(["category", "complexity", "cta", "source", "version", "currency"]);

export function sanitizeProps(props: Record<string, string | number | boolean | null | undefined> = {}) {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(props)) {
    if (ALLOWED_PROPS.has(k) && v !== null && v !== undefined) out[k] = String(v).slice(0, 60);
  }
  return out;
}

export async function trackServer(event: AnalyticsEvent, props?: Record<string, string | number | boolean | null | undefined>) {
  const domain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
  if (!domain) return;
  try {
    await fetch(`${process.env.PLAUSIBLE_API_HOST ?? "https://plausible.io"}/api/event`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "norq-server" },
      body: JSON.stringify({ name: event, domain, url: `${env.appUrl}/server/${event}`, props: sanitizeProps(props) }),
      cache: "no-store",
    });
  } catch (e) {
    log.warn("analytics event failed", e);
  }
}
