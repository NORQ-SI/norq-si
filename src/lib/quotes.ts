import "server-only";
import { z } from "zod";
import { db, inList } from "@/lib/db";
import { env } from "@/lib/env";
import { hashToken, newToken } from "@/lib/crypto";
import { audit } from "@/lib/audit";
import { sendEmail, teamRecipients } from "@/lib/email/send";
import { quoteEmail, teamCustomerMessageEmail } from "@/lib/email/templates";
import { changeProjectStatus } from "@/lib/projects";
import { getSettings } from "@/lib/settings";
import { trackServer } from "@/lib/analytics/server";
import { formatDate, formatMoney, toMinor } from "@/lib/utils";
import type { CurrentUser } from "@/lib/auth/session";
import type { Project, QuoteItem, QuoteVersion } from "@/lib/db/types";

const lines = z
  .string()
  .max(5000)
  .transform((s) => s.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 30));

export const quoteInputSchema = z.object({
  title: z.string().trim().min(3).max(200),
  scope: z.string().trim().min(10).max(10000),
  deliverables: lines,
  exclusions: lines,
  pricingMode: z.enum(["fixed", "itemized"]),
  currency: z.string().trim().toLowerCase().regex(/^[a-z]{3}$/),
  fixedAmount: z.string().optional(),
  items: z
    .array(z.object({ description: z.string().trim().min(1).max(300), quantity: z.coerce.number().int().min(1).max(10000), unitAmount: z.string() }))
    .max(40)
    .default([]),
  taxLabel: z.string().trim().max(40).optional(),
  taxRatePercent: z.coerce.number().min(0).max(100).default(0),
  timeline: z.string().trim().min(2).max(300),
  revisionTerms: z.string().trim().max(2000).optional(),
  paymentTerms: z.string().trim().max(2000).optional(),
  expiresOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export type QuoteInput = z.input<typeof quoteInputSchema>;

/** Totals are always computed on the server from validated inputs. */
export function computeTotals(input: z.output<typeof quoteInputSchema>) {
  let items: { description: string; quantity: number; unit_amount_minor: number; amount_minor: number }[] = [];
  let subtotal: number;
  if (input.pricingMode === "fixed") {
    const amount = toMinor(input.fixedAmount ?? "", input.currency);
    if (amount === null || amount <= 0) throw new QuoteError("Enter a valid fixed price.");
    subtotal = amount;
  } else {
    if (!input.items.length) throw new QuoteError("Add at least one line item.");
    items = input.items.map((i) => {
      const unit = toMinor(i.unitAmount, input.currency);
      if (unit === null) throw new QuoteError(`Invalid amount for “${i.description}”.`);
      return { description: i.description, quantity: i.quantity, unit_amount_minor: unit, amount_minor: unit * i.quantity };
    });
    subtotal = items.reduce((s, i) => s + i.amount_minor, 0);
    if (subtotal <= 0) throw new QuoteError("The total must be greater than zero.");
  }
  const taxRateBps = Math.round(input.taxRatePercent * 100);
  const tax = Math.round((subtotal * taxRateBps) / 10000);
  const total = subtotal + tax;
  if (!Number.isSafeInteger(total)) throw new QuoteError("Amount too large.");
  return { items, subtotal, taxRateBps, tax, total };
}

export class QuoteError extends Error {}

export async function getQuoteBundle(projectId: string) {
  const quote = await db().findOne("quotes", { project_id: projectId });
  if (!quote) return { quote: null, versions: [] as QuoteVersion[], items: new Map<string, QuoteItem[]>() };
  const versions = await db().findMany("quote_versions", { quote_id: quote.id }, { orderBy: "version", ascending: false });
  const allItems = versions.length ? await db().findMany("quote_items", { quote_version_id: inList(versions.map((v) => v.id)) }, { orderBy: "position", ascending: true }) : [];
  const items = new Map<string, QuoteItem[]>();
  for (const it of allItems) items.set(it.quote_version_id, [...(items.get(it.quote_version_id) ?? []), it]);
  return { quote, versions, items };
}

export async function saveQuoteDraft(project: Project, raw: QuoteInput, actor: CurrentUser) {
  const input = quoteInputSchema.parse(raw);
  const settings = await getSettings();
  if (!settings.currencies.includes(input.currency)) throw new QuoteError("Currency is not enabled in settings.");
  if (!settings.taxEnabled && input.taxRatePercent > 0) throw new QuoteError("Taxes are not enabled in settings.");
  const expires = new Date(`${input.expiresOn}T23:59:59Z`);
  if (expires < new Date()) throw new QuoteError("Expiry date must be in the future.");
  if (["paid", "in_progress", "completed", "cancelled"].includes(project.status)) throw new QuoteError("This project can no longer be quoted.");
  const t = computeTotals(input);

  let quote = await db().findOne("quotes", { project_id: project.id });
  quote ??= await db().insert("quotes", { project_id: project.id, current_version_id: null, accepted_version_id: null });
  const latest = (await db().findMany("quote_versions", { quote_id: quote.id }, { orderBy: "version", ascending: false, limit: 1 }))[0];

  const fields = {
    title: input.title,
    scope: input.scope,
    deliverables: input.deliverables,
    exclusions: input.exclusions,
    pricing_mode: input.pricingMode,
    currency: input.currency,
    subtotal_minor: t.subtotal,
    tax_label: input.taxRatePercent > 0 ? input.taxLabel || "Tax" : null,
    tax_rate_bps: t.taxRateBps,
    tax_minor: t.tax,
    total_minor: t.total,
    timeline: input.timeline,
    revision_terms: input.revisionTerms || null,
    payment_terms: input.paymentTerms || null,
    expires_at: expires.toISOString(),
  };

  let version: QuoteVersion;
  if (latest && latest.status === "draft") {
    [version] = await db().update("quote_versions", { id: latest.id, status: "draft" }, fields);
    if (!version) throw new QuoteError("This draft was changed elsewhere. Reload and try again.");
    await db().remove("quote_items", { quote_version_id: version.id });
  } else {
    version = await db().insert("quote_versions", {
      ...fields,
      quote_id: quote.id,
      project_id: project.id,
      version: (latest?.version ?? 0) + 1,
      status: "draft",
      created_by: actor.id,
      sent_at: null,
      accepted_at: null,
      accepted_by_email: null,
    });
  }
  for (const [i, item] of t.items.entries()) await db().insert("quote_items", { ...item, quote_version_id: version.id, position: i });
  await db().update("quotes", { id: quote.id }, { current_version_id: version.id });
  await db().update("projects", { id: project.id }, { proposal_status: "draft" });
  if (["submitted", "under_review", "awaiting_clarification"].includes(project.status)) await changeProjectStatus(project, "quote_prepared", actor);
  await audit(actor, "quote.draft_saved", "quote_version", version.id, { version: version.version, total_minor: t.total, currency: input.currency });
  return version;
}

export async function sendQuote(project: Project, actor: CurrentUser) {
  const quote = await db().findOne("quotes", { project_id: project.id });
  const version = quote?.current_version_id ? await db().findOne("quote_versions", { id: quote.current_version_id }) : null;
  if (!quote || !version || version.status !== "draft") throw new QuoteError("There is no draft to send.");
  if (new Date(version.expires_at) < new Date()) throw new QuoteError("This draft has already expired. Update the expiry date.");

  await db().update("quote_versions", { quote_id: quote.id, status: "sent" }, { status: "superseded" });
  const now = new Date().toISOString();
  const [sent] = await db().update("quote_versions", { id: version.id, status: "draft" }, { status: "sent", sent_at: now });
  if (!sent) throw new QuoteError("This draft was changed elsewhere.");

  const token = newToken();
  await db().insert("auth_tokens", {
    token_hash: hashToken(token),
    purpose: "proposal",
    email: project.customer_email,
    project_id: project.id,
    quote_version_id: version.id,
    redirect_to: null,
    expires_at: new Date(Math.min(new Date(version.expires_at).getTime(), Date.now() + env.auth.proposalLinkDays * 86400_000)).toISOString(),
  });
  await db().update("projects", { id: project.id }, {
    proposal_status: "sent",
    quoted_amount_minor: version.total_minor,
    currency: version.currency,
    delivery_timeline: version.timeline,
  });
  const fresh = (await db().findOne("projects", { id: project.id }))!;
  await changeProjectStatus(fresh, "quote_sent", actor);
  await sendEmail({
    to: project.customer_email,
    projectId: project.id,
    template: version.version > 1 ? "quote_revision" : "quote_delivery",
    ...quoteEmail({
      name: project.customer_name,
      reference: project.reference,
      title: version.title,
      total: formatMoney(version.total_minor, version.currency),
      expires: formatDate(version.expires_at),
      url: `${env.appUrl}/proposal/${token}`,
      revision: version.version > 1,
    }),
  });
  await audit(actor, "quote.sent", "quote_version", version.id, { version: version.version });
  await trackServer("quote_sent", { version: version.version, currency: version.currency });
  return sent;
}

export type ProposalAccess =
  | { ok: true; project: Project; version: QuoteVersion; items: QuoteItem[]; latest: boolean; token?: string }
  | { ok: false; reason: "invalid" | "expired" };

export async function resolveProposalToken(token: string): Promise<ProposalAccess> {
  if (!token || token.length > 100) return { ok: false, reason: "invalid" };
  const row = await db().findOne("auth_tokens", { token_hash: hashToken(token), purpose: "proposal" });
  if (!row || !row.quote_version_id || !row.project_id) return { ok: false, reason: "invalid" };
  if (new Date(row.expires_at) < new Date()) return { ok: false, reason: "expired" };
  return loadProposal(row.project_id, row.quote_version_id, token);
}

export async function loadProposal(projectId: string, versionId: string, token?: string): Promise<ProposalAccess> {
  const [project, version] = await Promise.all([db().findOne("projects", { id: projectId }), db().findOne("quote_versions", { id: versionId })]);
  if (!project || !version || version.project_id !== project.id || version.status === "draft") return { ok: false, reason: "invalid" };
  const quote = await db().findOne("quotes", { id: version.quote_id });
  const items = await db().findMany("quote_items", { quote_version_id: version.id }, { orderBy: "position", ascending: true });
  return { ok: true, project, version, items, latest: quote?.current_version_id === version.id, token };
}

export function proposalState(v: QuoteVersion, latest: boolean) {
  if (v.status === "accepted") return "accepted" as const;
  if (!latest || v.status === "superseded") return "superseded" as const;
  if (new Date(v.expires_at) < new Date() || v.status === "expired") return "expired" as const;
  return "open" as const;
}

/** Accept the CURRENT, unexpired, sent version. Anything else is refused. */
export async function acceptProposal(access: Extract<ProposalAccess, { ok: true }>, acceptedBy: string) {
  const { project, version } = access;
  const state = proposalState(version, access.latest);
  if (state === "accepted") return version;
  if (state !== "open") throw new QuoteError(state === "expired" ? "This proposal has expired. Please contact us for an updated proposal." : "A newer proposal is available.");
  const now = new Date().toISOString();
  const [accepted] = await db().update("quote_versions", { id: version.id, status: "sent" }, { status: "accepted", accepted_at: now, accepted_by_email: acceptedBy });
  if (!accepted) throw new QuoteError("This proposal can no longer be accepted.");
  await db().update("quotes", { id: version.quote_id }, { accepted_version_id: version.id });
  await db().update("projects", { id: project.id }, { proposal_status: "accepted" });
  await changeProjectStatus({ ...project, proposal_status: "accepted" }, "awaiting_payment", null);
  await audit({ id: project.customer_id ?? "", email: acceptedBy }, "quote.accepted", "quote_version", version.id, { version: version.version });
  await trackServer("quote_accepted", { version: version.version });
  return accepted;
}

export async function addCustomerMessage(project: Project, body: string, authorId: string | null) {
  const text = body.trim();
  if (text.length < 1 || text.length > 5000) throw new QuoteError("Please enter a message under 5,000 characters.");
  await db().insert("customer_messages", { project_id: project.id, author_id: authorId, author_role: "customer", body: text });
  if (teamRecipients().length)
    await sendEmail({
      to: teamRecipients(),
      projectId: project.id,
      template: "team_customer_message",
      ...teamCustomerMessageEmail({ reference: project.reference, url: `${env.appUrl}/admin/projects/${project.id}` }),
    });
}
