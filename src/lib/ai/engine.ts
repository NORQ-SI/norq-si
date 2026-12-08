import "server-only";
import { generateText, Output } from "ai";
import { env, features } from "@/lib/env";
import { log } from "@/lib/log";
import { assessmentSchema, type Assessment } from "./schema";
import { NORQ_SYSTEM_PROMPT } from "./system-prompt";
import { sampleAssessment } from "./sample";

export type AssessResult =
  | { ok: true; assessment: Assessment; isSample: boolean }
  | { ok: false; error: "not_configured" | "failed" };

export interface AssessInput {
  prompt: string;
  refinements: string[];
  previous: Assessment | null;
}

function buildUserMessage({ prompt, refinements, previous }: AssessInput) {
  const parts = [`<customer_request>\n${prompt}\n</customer_request>`];
  if (previous) parts.push(`<previous_assessment>\n${JSON.stringify(previous)}\n</previous_assessment>`);
  refinements.forEach((r, i) => parts.push(`<refinement index="${i + 1}">\n${r}\n</refinement>`));
  parts.push(
    previous
      ? "Produce an updated preliminary assessment that incorporates the refinements."
      : "Produce the preliminary project assessment.",
  );
  return parts.join("\n\n");
}

/**
 * The public assessment engine. It has no tools and no access to data: it
 * turns text into a schema-validated outline, nothing else.
 */
export async function assess(input: AssessInput): Promise<AssessResult> {
  if (!features.ai) {
    if (features.aiDevSample) return { ok: true, assessment: sampleAssessment(input), isSample: true };
    return { ok: false, error: "not_configured" };
  }
  try {
    const { output } = await generateText({
      model: env.ai.model!,
      instructions: NORQ_SYSTEM_PROMPT,
      prompt: buildUserMessage(input),
      output: Output.object({ schema: assessmentSchema }),
      temperature: 0.4,
      maxRetries: 1,
      timeout: 45_000,
    });
    const parsed = assessmentSchema.safeParse(output);
    if (!parsed.success) {
      log.warn("assessment failed schema validation");
      return { ok: false, error: "failed" };
    }
    return { ok: true, assessment: parsed.data, isSample: false };
  } catch (e) {
    log.error("assessment generation failed", e);
    return { ok: false, error: "failed" };
  }
}
