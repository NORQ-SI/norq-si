import type { Assessment } from "./schema";
import type { AssessInput } from "./engine";

/**
 * DEVELOPMENT ADAPTER. Produces a fixed-shape sample so the product flow can
 * be exercised without AI credentials. The UI labels it "Development sample"
 * and it is never available in production.
 */
export function sampleAssessment({ prompt, refinements }: AssessInput): Assessment {
  const p = `${prompt} ${refinements.join(" ")}`.toLowerCase();
  const pick = <T,>(pairs: [RegExp, T][], d: T) => pairs.find(([re]) => re.test(p))?.[1] ?? d;
  const category = pick<Assessment["category"]>(
    [
      [/website|site|app|landing|shop|store/, "websites_applications"],
      [/automat|workflow|agent|bot/, "ai_automation"],
      [/research|market|competitor|strategy/, "research_strategy"],
      [/integrat|crm|erp|api|sync/, "systems_integrations"],
      [/dashboard|report|analytics|data/, "business_intelligence"],
      [/brand|video|content|design|copy/, "creative_content"],
      [/marketing|growth|seo|ads|campaign/, "marketing_growth"],
    ],
    "custom",
  );
  const cta = pick<Assessment["ctaLabel"]>(
    [
      [/research|market/, "Commission full research"],
      [/automat/, "Automate my business"],
      [/website|app|build/, "Get this built"],
      [/brand|video|design/, "Bring this to life"],
    ],
    "Request execution",
  );
  const short = prompt.replace(/\s+/g, " ").slice(0, 60).trim();
  return {
    title: `Development sample: ${short.length > 3 ? short : "Custom project"}`,
    summary:
      "This is a development sample generated without an AI provider. With credentials configured, NORQ Intelligence produces a tailored assessment of the request here.",
    objective: "Illustrate the assessment layout and project flow during development.",
    recommendedSolution: "A scoped project delivered by the NORQ team after professional review.",
    solutionComponents: ["Discovery and requirements confirmation", "Solution design", "Implementation", "Quality review and handover"],
    implementationApproach: ["Confirm objectives and constraints", "Design the solution", "Build and test", "Deliver and document"],
    deliverables: ["Agreed project deliverables", "Handover documentation"],
    benefits: ["A professionally executed outcome without managing the technical work"],
    complexity: refinements.length ? "advanced" : "moderate",
    category,
    assumptions: ["Requirements will be confirmed during professional review"],
    dependencies: ["Access to any relevant accounts or materials"],
    clarificationQuestions: ["What does a successful outcome look like for you?"],
    ctaLabel: cta,
    eligibleForReview: true,
    requiresSpecialistReview: false,
    specialistReviewReason: null,
  };
}
