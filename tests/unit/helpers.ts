import { vi } from "vitest";

vi.mock("next/headers", () => {
  const jar = new Map<string, string>();
  return {
    cookies: async () => ({
      get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined),
      set: (k: string, v: string) => void jar.set(k, v),
      delete: (k: string) => void jar.delete(k),
    }),
    headers: async () => new Headers({ "x-forwarded-for": "203.0.113.7" }),
  };
});

import { __setDb, db } from "@/lib/db";
import { createDevStore } from "@/lib/db/dev-store";

export function freshDb() {
  __setDb(createDevStore({ file: null }));
  return db();
}

export async function seedAcceptedQuote(opts: { total?: number; currency?: string } = {}) {
  const total = opts.total ?? 250000;
  const currency = opts.currency ?? "eur";
  const staff = await db().insert("profiles", { email: "pm@norq.test", full_name: "PM" });
  const project = await db().insert("projects", {
    reference: `NQ-TEST-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    customer_email: "customer@norq.test",
    customer_name: "Customer",
    customer_id: null,
    privacy_consent_at: new Date().toISOString(),
    marketing_consent: false,
    title: "Website",
    original_prompt: "Build me a website please",
    status: "awaiting_payment",
    proposal_status: "accepted",
    payment_status: "none",
    assigned_to: null,
  });
  const quote = await db().insert("quotes", { project_id: project.id, current_version_id: null, accepted_version_id: null });
  const version = await db().insert("quote_versions", {
    quote_id: quote.id,
    project_id: project.id,
    version: 1,
    status: "accepted",
    title: "Website build",
    scope: "Design and build",
    deliverables: ["Website"],
    exclusions: [],
    pricing_mode: "fixed",
    currency,
    subtotal_minor: total,
    tax_label: null,
    tax_rate_bps: 0,
    tax_minor: 0,
    total_minor: total,
    timeline: "3 weeks",
    revision_terms: null,
    payment_terms: null,
    expires_at: new Date(Date.now() + 86400_000).toISOString(),
    created_by: staff.id,
    sent_at: new Date().toISOString(),
    accepted_at: new Date().toISOString(),
    accepted_by_email: "customer@norq.test",
  });
  await db().update("quotes", { id: quote.id }, { current_version_id: version.id, accepted_version_id: version.id });
  return { project, quote, version, staff };
}
