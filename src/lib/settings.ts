import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";

/**
 * Business settings editable by admins at /admin/settings.
 * Defaults are deliberately empty where the business owner has not decided.
 */
export const settingsSchema = z.object({
  legalEntityName: z.string().max(200).nullable(),
  contactEmail: z.email().nullable(),
  businessAddress: z.string().max(500).nullable(),
  responseTimeCommitment: z.string().max(200).nullable(),
  budgetRanges: z.array(z.string().min(1).max(60)).max(12),
  currencies: z.array(z.string().regex(/^[a-z]{3}$/)).min(1).max(10),
  defaultCurrency: z.string().regex(/^[a-z]{3}$/),
  taxEnabled: z.boolean(),
  defaultTaxLabel: z.string().max(40).nullable(),
  defaultTaxRateBps: z.number().int().min(0).max(10000),
  quoteValidityDays: z.number().int().min(1).max(365),
  defaultRevisionTerms: z.string().max(2000).nullable(),
  defaultPaymentTerms: z.string().max(2000).nullable(),
  policiesApproved: z.boolean(),
});
export type Settings = z.infer<typeof settingsSchema>;

export const DEFAULT_SETTINGS: Settings = {
  legalEntityName: null,
  contactEmail: null,
  businessAddress: null,
  responseTimeCommitment: null,
  budgetRanges: [],
  currencies: ["eur", "usd", "gbp"],
  defaultCurrency: "eur",
  taxEnabled: false,
  defaultTaxLabel: null,
  defaultTaxRateBps: 0,
  quoteValidityDays: 30,
  defaultRevisionTerms: null,
  defaultPaymentTerms: null,
  policiesApproved: false,
};

export async function getSettings(): Promise<Settings> {
  try {
    const row = await db().findOne("app_settings", { key: "business" });
    if (!row) return DEFAULT_SETTINGS;
    const parsed = settingsSchema.safeParse({ ...DEFAULT_SETTINGS, ...(row.value as object) });
    return parsed.success ? parsed.data : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(next: Settings, actorId: string) {
  const value = settingsSchema.parse(next);
  const existing = await db().findOne("app_settings", { key: "business" });
  if (existing) await db().update("app_settings", { key: "business" }, { value, updated_by: actorId, updated_at: new Date().toISOString() });
  else await db().insert("app_settings", { key: "business", value, updated_by: actorId, updated_at: new Date().toISOString() });
}
