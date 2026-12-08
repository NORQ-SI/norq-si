import { describe, expect, it } from "vitest";
import { formatMoney, toMinor } from "@/lib/utils";
import { redactSecrets } from "@/lib/ai/sanitize";
import { assessmentSchema } from "@/lib/ai/schema";
import { sampleAssessment } from "@/lib/ai/sample";
import { safeRedirect } from "@/lib/auth/magic-link";
import { computeTotals, quoteInputSchema } from "@/lib/quotes";
import "./helpers";

describe("money", () => {
  it("parses major units into integer minor units", () => {
    expect(toMinor("2500", "eur")).toBe(250000);
    expect(toMinor("2,500.5", "eur")).toBe(250050);
    expect(toMinor("12.345", "eur")).toBeNull();
    expect(toMinor("-5", "eur")).toBeNull();
    expect(toMinor("1e5", "eur")).toBeNull();
    expect(toMinor("5000", "jpy")).toBe(5000);
    expect(toMinor("50.5", "jpy")).toBeNull();
  });
  it("formats minor units", () => {
    expect(formatMoney(250000, "eur")).toBe("€2,500.00");
  });
});

describe("quote totals are computed server-side", () => {
  const base = { title: "Site", scope: "Design and build a site", deliverables: "A\nB", exclusions: "", currency: "eur", timeline: "3 weeks", expiresOn: "2099-01-01" };
  it("fixed price with tax", () => {
    const t = computeTotals(quoteInputSchema.parse({ ...base, pricingMode: "fixed", fixedAmount: "1000", taxRatePercent: 22 }));
    expect(t).toMatchObject({ subtotal: 100000, tax: 22000, total: 122000, taxRateBps: 2200 });
  });
  it("itemized", () => {
    const t = computeTotals(
      quoteInputSchema.parse({ ...base, pricingMode: "itemized", items: [{ description: "Design", quantity: 2, unitAmount: "300" }, { description: "Build", quantity: 1, unitAmount: "1200.50" }] }),
    );
    expect(t.subtotal).toBe(180050);
    expect(t.items[0].amount_minor).toBe(60000);
  });
  it("rejects zero and invalid prices", () => {
    expect(() => computeTotals(quoteInputSchema.parse({ ...base, pricingMode: "fixed", fixedAmount: "0" }))).toThrow();
    expect(() => computeTotals(quoteInputSchema.parse({ ...base, pricingMode: "itemized", items: [] }))).toThrow();
  });
});

describe("AI output validation", () => {
  it("accepts a valid assessment", () => {
    expect(assessmentSchema.safeParse(sampleAssessment({ prompt: "Build a website", refinements: [], previous: null })).success).toBe(true);
  });
  it("rejects malformed model output", () => {
    const bad = { ...sampleAssessment({ prompt: "x", refinements: [], previous: null }), complexity: "trivial" };
    expect(assessmentSchema.safeParse(bad).success).toBe(false);
    expect(assessmentSchema.safeParse({ title: "Only a title" }).success).toBe(false);
  });
});

describe("input safety", () => {
  it("redacts obvious secrets", () => {
    const r = redactSecrets("my key is sk_live_ABCDEFGHIJKLMNOPQRST and card 4242 4242 4242 4242, password: hunter2");
    expect(r.redacted).toBe(true);
    expect(r.text).not.toContain("sk_live_ABCDEF");
    expect(r.text).not.toContain("4242 4242");
    expect(r.text).not.toContain("hunter2");
  });
  it("only allows same-origin relative redirects", () => {
    expect(safeRedirect("/dashboard/projects/1")).toBe("/dashboard/projects/1");
    expect(safeRedirect("https://evil.example")).toBe("/dashboard");
    expect(safeRedirect("//evil.example")).toBe("/dashboard");
    expect(safeRedirect("/\\evil.example")).toBe("/dashboard");
  });
});
