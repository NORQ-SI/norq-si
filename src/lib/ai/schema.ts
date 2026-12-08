import { z } from "zod";

export const COMPLEXITY = ["foundational", "moderate", "advanced", "enterprise"] as const;
export const CATEGORIES = [
  "ai_automation",
  "websites_applications",
  "business_intelligence",
  "creative_content",
  "marketing_growth",
  "systems_integrations",
  "research_strategy",
  "custom",
] as const;
export const CTA_LABELS = [
  "Get this built",
  "Get this solved",
  "Automate my business",
  "Commission full research",
  "Bring this to life",
  "Request execution",
] as const;

export const COMPLEXITY_LABEL: Record<(typeof COMPLEXITY)[number], string> = {
  foundational: "Foundational",
  moderate: "Moderate",
  advanced: "Advanced",
  enterprise: "Enterprise-level",
};
export const CATEGORY_LABEL: Record<(typeof CATEGORIES)[number], string> = {
  ai_automation: "AI and automation",
  websites_applications: "Websites and applications",
  business_intelligence: "Business intelligence",
  creative_content: "Creative and content",
  marketing_growth: "Marketing and growth",
  systems_integrations: "Systems and integrations",
  research_strategy: "Research and strategy",
  custom: "Custom project",
};

const line = z.string().trim().min(2).max(280);

/**
 * The only shape an assessment may take. Model output that does not parse is
 * rejected, never rendered. All fields are required (nullable where optional)
 * for compatibility with providers' strict structured-output modes.
 */
export const assessmentSchema = z.object({
  title: z.string().trim().min(3).max(90).describe("Concise project title, title case, no quotes"),
  summary: z.string().trim().min(10).max(600).describe("One or two sentences restating the request and how it could be addressed"),
  objective: z.string().trim().min(5).max(300).describe("The customer's underlying business or personal objective"),
  recommendedSolution: z.string().trim().min(10).max(600).describe("The recommended solution in plain language"),
  solutionComponents: z.array(line).min(2).max(7).describe("Key components of the proposed solution, short noun phrases"),
  implementationApproach: z.array(line).min(2).max(6).describe("High-level, ordered implementation phases"),
  deliverables: z.array(line).min(1).max(8).describe("Potential deliverables the customer would receive"),
  benefits: z.array(line).min(1).max(5).describe("Expected, non-guaranteed benefits"),
  complexity: z.enum(COMPLEXITY),
  category: z.enum(CATEGORIES),
  assumptions: z.array(line).max(6),
  dependencies: z.array(line).max(6).describe("Access, data, accounts or decisions the project depends on"),
  clarificationQuestions: z.array(line).max(4).describe("Only questions that materially change the solution"),
  ctaLabel: z.enum(CTA_LABELS),
  eligibleForReview: z.boolean().describe("False only for requests NORQ must not take on (unlawful, harmful, or not a project)"),
  requiresSpecialistReview: z.boolean().describe("True for regulated, specialist or external-access work"),
  specialistReviewReason: z.string().trim().max(280).nullable(),
});

export type Assessment = z.infer<typeof assessmentSchema>;

export const PROMPT_MIN_CHARS = 12;
