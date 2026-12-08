import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";
import { db, UniqueViolation } from "@/lib/db";
import { env, isProduction } from "@/lib/env";
import { hashToken, newProjectReference, newToken } from "@/lib/crypto";
import { assessmentSchema, CATEGORY_LABEL, COMPLEXITY_LABEL, type Assessment } from "@/lib/ai/schema";
import { cleanText, redactSecrets } from "@/lib/ai/sanitize";
import { clearPreview, getPreviewSession, validatePrompt } from "@/lib/preview";
import { rateLimit } from "@/lib/rate-limit";
import { sendEmail, teamRecipients } from "@/lib/email/send";
import { completionEmail, progressEmail, submissionConfirmationEmail, teamNewProjectEmail, clarificationEmail } from "@/lib/email/templates";
import { getSettings } from "@/lib/settings";
import { audit } from "@/lib/audit";
import { trackServer } from "@/lib/analytics/server";
import { STATUS_LABEL } from "@/lib/utils";
import type { ChatTurn, Project, ProjectStatus } from "@/lib/db/types";

const optionalText = (max: number) =>
  z
    .string()
    .max(max)
    .transform((s) => cleanText(s))
    .transform((s) => (s === "" ? null : s))
    .nullable()
    .optional()
    .transform((v) => v ?? null);

export const submissionSchema = z.object({
  fullName: z.string().transform(cleanText).pipe(z.string().min(2, "Please enter your full name.").max(200)),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Please enter a valid email address.").max(254)),
  company: optionalText(200),
  website: optionalText(300).refine((v) => !v || /^(https?:\/\/)?[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(v), "Please enter a valid website."),
  phone: optionalText(40).refine((v) => !v || /^[+\d\s().-]{6,40}$/.test(v), "Please enter a valid phone number."),
  deadline: optionalText(120),
  requirements: optionalText(5000),
  budgetRange: optionalText(60),
  prompt: z.string().optional(),
  privacyConsent: z.literal("on", { error: "Please confirm you agree to the privacy notice." }),
  marketingConsent: z.string().optional(),
});

export type SubmissionFieldErrors = Partial<Record<keyof z.input<typeof submissionSchema> | "form", string>>;
export type SubmitResult = { ok: true; reference: string } | { ok: false; errors: SubmissionFieldErrors };

const LAST_REF_COOKIE = "norq_last_ref";

/** One-off authenticated access link (magic link) sent with confirmations and updates. */
export async function createAccessLink(email: string, redirectTo: string, hours = 72) {
  const token = newToken();
  await db().insert("auth_tokens", {
    token_hash: hashToken(token),
    purpose: "magic_link",
    email,
    redirect_to: redirectTo,
    expires_at: new Date(Date.now() + hours * 3600_000).toISOString(),
  });
  return `${env.appUrl}/auth/verify?token=${encodeURIComponent(token)}`;
}

export async function submitProject(form: FormData): Promise<SubmitResult> {
  const raw = Object.fromEntries(Array.from(form.entries()).filter(([, v]) => typeof v === "string"));
  const parsed = submissionSchema.safeParse(raw);
  if (!parsed.success) {
    const errors: SubmissionFieldErrors = {};
    for (const issue of parsed.error.issues) {
      const k = issue.path[0] as keyof SubmissionFieldErrors;
      errors[k] ??= issue.message;
    }
    return { ok: false, errors };
  }
  if (!(await rateLimit("submit", env.rateLimit.submitPerHour)).ok)
    return { ok: false, errors: { form: "Too many submissions from this connection. Please try again later." } };

  const d = parsed.data;
  const settings = await getSettings();
  if (d.budgetRange && !settings.budgetRanges.includes(d.budgetRange)) return { ok: false, errors: { budgetRange: "Please choose a listed budget range." } };

  // Carry forward the preview (prompt, assessment, refinements) from the server, not the browser.
  const preview = await getPreviewSession();
  let prompt: string;
  let assessment: Assessment | null = null;
  let turns: ChatTurn[] = [];
  let isSample = false;
  if (preview) {
    prompt = preview.turns.find((t) => t.role === "customer")?.content ?? "";
    const a = assessmentSchema.safeParse(preview.latest_assessment);
    assessment = a.success ? a.data : null;
    turns = preview.turns;
    isSample = preview.is_sample;
  } else {
    const v = validatePrompt(d.prompt);
    if (!v.ok) return { ok: false, errors: { prompt: v.error } };
    prompt = v.text;
  }

  const now = new Date().toISOString();
  let project: Project | null = null;
  for (let attempt = 0; attempt < 5 && !project; attempt++) {
    try {
      project = await db().insert("projects", {
        reference: newProjectReference(),
        customer_email: d.email,
        customer_name: d.fullName,
        company: d.company,
        website: d.website,
        phone: d.phone,
        desired_deadline: d.deadline,
        additional_requirements: d.requirements ? redactSecrets(d.requirements).text : null,
        budget_range: d.budgetRange,
        marketing_consent: d.marketingConsent === "on",
        privacy_consent_at: now,
        title: assessment?.title.replace(/^Development sample: /, "") ?? prompt.slice(0, 80),
        category: assessment?.category ?? null,
        original_prompt: prompt,
        assessment,
        assessment_is_sample: isSample,
        status: "submitted",
        proposal_status: "none",
        payment_status: "none",
        assigned_to: null,
        quoted_amount_minor: null,
        currency: null,
        delivery_timeline: null,
        customer_status_note: null,
      });
    } catch (e) {
      if (!(e instanceof UniqueViolation)) throw e;
    }
  }
  if (!project) return { ok: false, errors: { form: "We could not save your request. Please try again." } };

  if (turns.length) await db().insert("project_conversations", { project_id: project.id, turns });
  await db().insert("project_status_history", { project_id: project.id, from_status: null, to_status: "submitted", changed_by: null, note: null });
  const existingProfile = await db().findOne("profiles", { email: d.email });
  if (existingProfile) await db().update("projects", { id: project.id }, { customer_id: existingProfile.id });
  await audit(null, "project.submitted", "project", project.id, { reference: project.reference });

  const accessUrl = await createAccessLink(d.email, `/dashboard/projects/${project.id}`);
  await sendEmail({
    to: d.email,
    projectId: project.id,
    template: "submission_confirmation",
    ...submissionConfirmationEmail({
      name: d.fullName,
      reference: project.reference,
      title: project.title,
      url: accessUrl,
      responseTime: settings.responseTimeCommitment,
    }),
  });
  if (teamRecipients().length) {
    await sendEmail({
      to: teamRecipients(),
      projectId: project.id,
      template: "team_new_project",
      ...teamNewProjectEmail({
        reference: project.reference,
        title: project.title,
        category: assessment ? CATEGORY_LABEL[assessment.category] : null,
        complexity: assessment ? COMPLEXITY_LABEL[assessment.complexity] : null,
        url: `${env.appUrl}/admin/projects/${project.id}`,
      }),
    });
  }

  await clearPreview();
  (await cookies()).set(LAST_REF_COOKIE, project.reference, { httpOnly: true, secure: isProduction, sameSite: "lax", path: "/", maxAge: 3600 });
  await trackServer("project_submitted", { category: assessment?.category });
  return { ok: true, reference: project.reference };
}

export async function lastSubmittedReference() {
  return (await cookies()).get(LAST_REF_COOKIE)?.value ?? null;
}

/** Customer-visible project status changes. Records history and notifies the customer. */
export async function changeProjectStatus(
  project: Project,
  to: ProjectStatus,
  actor: { id: string; email: string } | null,
  opts: { note?: string | null; notify?: boolean } = {},
) {
  if (project.status === to) return project;
  const [updated] = await db().update("projects", { id: project.id }, { status: to, ...(opts.note !== undefined ? { customer_status_note: opts.note } : {}) });
  await db().insert("project_status_history", { project_id: project.id, from_status: project.status, to_status: to, changed_by: actor?.id ?? null, note: opts.note ?? null });
  await audit(actor, "project.status_changed", "project", project.id, { from: project.status, to });
  if (opts.notify) {
    const url = await createAccessLink(project.customer_email, `/dashboard/projects/${project.id}`);
    const base = { to: project.customer_email, projectId: project.id };
    if (to === "completed") {
      await sendEmail({ ...base, template: "project_completed", ...completionEmail({ name: project.customer_name, reference: project.reference, url }) });
      await trackServer("project_completed", { category: project.category });
    } else if (to === "awaiting_clarification") {
      await sendEmail({ ...base, template: "clarification_request", ...clarificationEmail({ name: project.customer_name, reference: project.reference, url }) });
    } else {
      await sendEmail({ ...base, template: "progress_update", ...progressEmail({ name: project.customer_name, reference: project.reference, status: STATUS_LABEL[to], url }) });
    }
  }
  return updated ?? project;
}
