import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Zero-decimal currencies per Stripe. Amounts for these are already whole units. */
const ZERO_DECIMAL = new Set(["bif", "clp", "djf", "gnf", "jpy", "kmf", "krw", "mga", "pyg", "rwf", "ugx", "vnd", "vuv", "xaf", "xof", "xpf"]);

export function minorUnitFactor(currency: string) {
  return ZERO_DECIMAL.has(currency.toLowerCase()) ? 1 : 100;
}

export function formatMoney(minor: number, currency: string, locale = "en-GB") {
  return new Intl.NumberFormat(locale, { style: "currency", currency: currency.toUpperCase() }).format(
    minor / minorUnitFactor(currency),
  );
}

/** Parse a user-entered major amount ("1,250.50") into integer minor units. Returns null if invalid. */
export function toMinor(input: string, currency: string): number | null {
  const clean = input.replace(/[\s,]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const factor = minorUnitFactor(currency);
  if (factor === 1 && clean.includes(".")) return null;
  const [whole, frac = ""] = clean.split(".");
  const minor = Number(whole) * factor + (factor === 100 ? Number(frac.padEnd(2, "0")) : 0);
  return Number.isSafeInteger(minor) ? minor : null;
}

export function formatDate(iso: string | null | undefined, withTime = false) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(iso));
}

export const STATUS_LABEL: Record<string, string> = {
  submitted: "Submitted",
  under_review: "Under review",
  awaiting_clarification: "Awaiting clarification",
  quote_prepared: "Quote prepared",
  quote_sent: "Quote sent",
  awaiting_payment: "Awaiting payment",
  paid: "Paid",
  in_progress: "In progress",
  awaiting_feedback: "Awaiting your feedback",
  completed: "Completed",
  cancelled: "Cancelled",
};
