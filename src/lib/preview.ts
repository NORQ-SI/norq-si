import "server-only";
import { cookies } from "next/headers";
import { db, lessThan } from "@/lib/db";
import { env, isProduction } from "@/lib/env";
import { hashIp, hashToken, newToken } from "@/lib/crypto";
import { assess } from "@/lib/ai/engine";
import { assessmentSchema, PROMPT_MIN_CHARS, type Assessment } from "@/lib/ai/schema";
import { cleanText, redactSecrets } from "@/lib/ai/sanitize";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { trackServer } from "@/lib/analytics/server";
import type { ChatTurn, PreviewSession } from "@/lib/db/types";

export const PREVIEW_COOKIE = "norq_preview";

export interface PreviewState {
  turns: { role: "customer" | "norq"; text?: string; assessment?: Assessment; at: string }[];
  assessment: Assessment | null;
  isSample: boolean;
  refinementsLeft: number;
  redacted?: boolean;
}

export type PreviewResult = { ok: true; state: PreviewState } | { ok: false; error: string };

function toState(s: PreviewSession, redacted = false): PreviewState {
  return {
    turns: s.turns.map((t) => {
      if (t.role === "customer") return { role: t.role, text: t.content, at: t.at };
      const parsed = assessmentSchema.safeParse(JSON.parse(t.content));
      return { role: t.role, assessment: parsed.success ? parsed.data : undefined, at: t.at };
    }),
    assessment: (s.latest_assessment as Assessment | null) ?? null,
    isSample: s.is_sample,
    refinementsLeft: Math.max(0, env.ai.maxRefinements - s.refinement_count),
    redacted,
  };
}

export function validatePrompt(raw: unknown): { ok: true; text: string; redacted: boolean } | { ok: false; error: string } {
  if (typeof raw !== "string") return { ok: false, error: "Please describe what you would like to accomplish." };
  const cleaned = cleanText(raw);
  if (cleaned.length < PROMPT_MIN_CHARS) return { ok: false, error: "Add a little more detail so we can assess your request." };
  if (cleaned.length > env.ai.maxPromptChars) return { ok: false, error: `Please keep your request under ${env.ai.maxPromptChars.toLocaleString()} characters.` };
  const { text, redacted } = redactSecrets(cleaned);
  return { ok: true, text, redacted };
}

const ERRORS = {
  not_configured: "Assessments are temporarily unavailable. You can still submit your request for professional review.",
  failed: "We could not prepare an assessment just now. Please try again in a moment.",
  rate: "You have reached the preview limit for now. Please try again later or submit your request for review.",
};

export async function getPreviewSession(): Promise<PreviewSession | null> {
  const token = (await cookies()).get(PREVIEW_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const s = await db().findOne("preview_sessions", { token_hash: hashToken(token) });
  if (!s || new Date(s.expires_at) < new Date()) return null;
  return s;
}

export async function getPreviewState(): Promise<PreviewState | null> {
  const s = await getPreviewSession();
  return s ? toState(s) : null;
}

export async function startPreview(raw: unknown): Promise<PreviewResult> {
  const v = validatePrompt(raw);
  if (!v.ok) return v;
  if (!(await rateLimit("preview", env.rateLimit.previewPerHour)).ok) return { ok: false, error: ERRORS.rate };
  await trackServer("prompt_submitted");
  const result = await assess({ prompt: v.text, refinements: [], previous: null });
  if (!result.ok) return { ok: false, error: ERRORS[result.error] };

  const now = new Date().toISOString();
  const token = newToken();
  const turns: ChatTurn[] = [
    { role: "customer", content: v.text, at: now },
    { role: "norq", content: JSON.stringify(result.assessment), at: now },
  ];
  // A new prompt starts a new preview; discard the previous one.
  const old = await getPreviewSession();
  if (old) await db().remove("preview_sessions", { id: old.id });
  const session = await db().insert("preview_sessions", {
    token_hash: hashToken(token),
    ip_hash: hashIp(await clientIp()),
    turns,
    refinement_count: 0,
    latest_assessment: result.assessment,
    is_sample: result.isSample,
    expires_at: new Date(Date.now() + env.ai.previewRetentionHours * 3600_000).toISOString(),
  });
  (await cookies()).set(PREVIEW_COOKIE, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: env.ai.previewRetentionHours * 3600,
  });
  await trackServer("preview_generated", { category: result.assessment.category, complexity: result.assessment.complexity });
  return { ok: true, state: toState(session, v.redacted) };
}

export async function refinePreview(raw: unknown): Promise<PreviewResult> {
  const session = await getPreviewSession();
  if (!session) return { ok: false, error: "Your preview has expired. Please start a new request." };
  if (session.refinement_count >= env.ai.maxRefinements)
    return { ok: false, error: "You have used all refinements for this preview. Submit your request and our team will take it from here." };
  const v = validatePrompt(raw);
  if (!v.ok) return v;
  if (!(await rateLimit("preview", env.rateLimit.previewPerHour)).ok) return { ok: false, error: ERRORS.rate };

  const prompt = session.turns.find((t) => t.role === "customer")?.content ?? "";
  const refinements = session.turns.filter((t) => t.role === "customer").slice(1).map((t) => t.content);
  const result = await assess({ prompt, refinements: [...refinements, v.text], previous: session.latest_assessment as Assessment });
  if (!result.ok) return { ok: false, error: ERRORS[result.error] };

  const now = new Date().toISOString();
  const [updated] = await db().update(
    "preview_sessions",
    { id: session.id, refinement_count: session.refinement_count },
    {
      turns: [...session.turns, { role: "customer", content: v.text, at: now }, { role: "norq", content: JSON.stringify(result.assessment), at: now }],
      refinement_count: session.refinement_count + 1,
      latest_assessment: result.assessment,
      is_sample: session.is_sample || result.isSample,
    },
  );
  if (!updated) return { ok: false, error: "Your preview changed in another tab. Please reload." };
  await trackServer("preview_refined", { category: result.assessment.category });
  return { ok: true, state: toState(updated, v.redacted) };
}

export async function clearPreview() {
  const s = await getPreviewSession();
  if (s) await db().remove("preview_sessions", { id: s.id });
  (await cookies()).delete(PREVIEW_COOKIE);
}

/** Retention: called by the cleanup cron. */
export async function purgeExpiredPreviews() {
  const now = new Date().toISOString();
  const previews = await db().remove("preview_sessions", { expires_at: lessThan(now) });
  const tokens = await db().remove("auth_tokens", { expires_at: lessThan(new Date(Date.now() - 7 * 86400_000).toISOString()) });
  const sessions = await db().remove("sessions", { expires_at: lessThan(now) });
  return { previews, tokens, sessions };
}
