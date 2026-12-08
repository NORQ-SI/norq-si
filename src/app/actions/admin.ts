"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { can, getProjectForStaff, isUuid, requireStaff } from "@/lib/dal";
import { audit } from "@/lib/audit";
import { changeProjectStatus, createAccessLink } from "@/lib/projects";
import { QuoteError, saveQuoteDraft, sendQuote, type QuoteInput } from "@/lib/quotes";
import { ensureProfile } from "@/lib/auth/session";
import { saveSettings, settingsSchema } from "@/lib/settings";
import { sendEmail } from "@/lib/email/send";
import { progressEmail } from "@/lib/email/templates";
import { FileRejected, putFile, validateFile } from "@/lib/storage";
import { PROJECT_STATUSES, type StaffRole } from "@/lib/db/types";
import { log } from "@/lib/log";

export type ActionResult = { ok: boolean; message?: string } | null;

const fail = (message: string): ActionResult => ({ ok: false, message });
const done = (message?: string): ActionResult => ({ ok: true, message });

async function guard<T>(fn: () => Promise<T>): Promise<T | ActionResult> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof QuoteError || e instanceof FileRejected) return fail(e.message);
    if (e instanceof z.ZodError) return fail(e.issues[0]?.message ?? "Please check the form.");
    if (e && typeof e === "object" && "digest" in e) throw e; // redirect / notFound
    log.error("admin action failed", e);
    return fail("Something went wrong. Please try again.");
  }
}

export async function updateStatusAction(projectId: string, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  return guard(async () => {
    const { user, project } = await getProjectForStaff(projectId);
    const to = z.enum(PROJECT_STATUSES).parse(form.get("status"));
    if (to === "paid" || project.status === "paid" && to === "awaiting_payment")
      return fail("Payment status is set only by verified payments.");
    const note = String(form.get("note") ?? "").trim().slice(0, 1000) || null;
    await changeProjectStatus(project, to, user, { note, notify: form.get("notify") === "on" });
    revalidatePath(`/admin/projects/${projectId}`);
    return done("Status updated.");
  }) as Promise<ActionResult>;
}

export async function assignAction(projectId: string, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  return guard(async () => {
    const { user, project } = await getProjectForStaff(projectId);
    if (!can.assign(user)) return fail("You don't have permission to assign projects.");
    const assignee = String(form.get("assignee") ?? "");
    if (assignee && !isUuid(assignee)) return fail("Invalid team member.");
    if (assignee) {
      const m = await db().findOne("team_memberships", { profile_id: assignee, active: true });
      if (!m) return fail("That person is not an active team member.");
      if (!(await db().findOne("project_assignments", { project_id: project.id, profile_id: assignee })))
        await db().insert("project_assignments", { project_id: project.id, profile_id: assignee, assigned_by: user.id });
    }
    await db().update("projects", { id: project.id }, { assigned_to: assignee || null });
    if (project.status === "submitted" && assignee) await changeProjectStatus(project, "under_review", user);
    await audit(user, "project.assigned", "project", project.id, { assignee: assignee || null });
    revalidatePath(`/admin/projects/${projectId}`);
    return done("Assignment saved.");
  }) as Promise<ActionResult>;
}

export async function addNoteAction(projectId: string, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  return guard(async () => {
    const { user, project } = await getProjectForStaff(projectId);
    const body = z.string().trim().min(1, "Write a note first.").max(10000).parse(form.get("body"));
    await db().insert("internal_notes", { project_id: project.id, author_id: user.id, body });
    await audit(user, "project.note_added", "project", project.id);
    revalidatePath(`/admin/projects/${projectId}`);
    return done("Note added.");
  }) as Promise<ActionResult>;
}

export async function staffMessageAction(projectId: string, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  return guard(async () => {
    const { user, project } = await getProjectForStaff(projectId);
    const body = z.string().trim().min(1, "Write a message first.").max(5000).parse(form.get("body"));
    await db().insert("customer_messages", { project_id: project.id, author_id: user.id, author_role: "staff", body });
    const url = await createAccessLink(project.customer_email, `/dashboard/projects/${project.id}`);
    await sendEmail({ to: project.customer_email, projectId: project.id, template: "staff_message", ...progressEmail({ name: project.customer_name, reference: project.reference, status: "New message from NORQ", url }) });
    await audit(user, "project.message_sent", "project", project.id);
    revalidatePath(`/admin/projects/${projectId}`);
    return done("Message sent to the customer.");
  }) as Promise<ActionResult>;
}

export async function saveQuoteAction(projectId: string, input: QuoteInput): Promise<ActionResult> {
  return guard(async () => {
    const { user, project } = await getProjectForStaff(projectId);
    if (!can.manageQuotes(user)) return fail("You don't have permission to edit quotes.");
    const v = await saveQuoteDraft(project, input, user);
    revalidatePath(`/admin/projects/${projectId}`);
    return done(`Draft version ${v.version} saved.`);
  }) as Promise<ActionResult>;
}

export async function sendQuoteAction(projectId: string): Promise<ActionResult> {
  return guard(async () => {
    const { user, project } = await getProjectForStaff(projectId);
    if (!can.manageQuotes(user)) return fail("You don't have permission to send quotes.");
    const v = await sendQuote(project, user);
    revalidatePath(`/admin/projects/${projectId}`);
    return done(`Version ${v.version} sent to the customer.`);
  }) as Promise<ActionResult>;
}

export async function addDeliverableAction(projectId: string, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  return guard(async () => {
    const { user, project } = await getProjectForStaff(projectId);
    const title = z.string().trim().min(2, "Add a title.").max(200).parse(form.get("title"));
    const description = String(form.get("description") ?? "").trim().slice(0, 1000) || null;
    const url = String(form.get("url") ?? "").trim();
    const file = form.get("file");
    if (file instanceof File && file.size > 0) {
      const bytes = await validateFile(file, { allowZip: true, maxBytes: 50 * 1024 * 1024 });
      const key = await putFile(`deliverables/${project.id}`, file.name, bytes, file.type);
      await db().insert("deliverables", { project_id: project.id, title, description, kind: "file", storage_path: key, url: null, file_name: file.name.slice(0, 200), created_by: user.id });
    } else if (url) {
      if (!/^https:\/\/[^\s]+$/.test(url)) return fail("Links must start with https://");
      await db().insert("deliverables", { project_id: project.id, title, description, kind: "link", storage_path: null, url, file_name: null, created_by: user.id });
    } else return fail("Attach a file or add an https link.");
    await audit(user, "deliverable.added", "project", project.id, { title });
    revalidatePath(`/admin/projects/${projectId}`);
    return done("Deliverable added. The customer can now access it.");
  }) as Promise<ActionResult>;
}

export async function markAttachmentAction(attachmentId: string, status: "clean" | "rejected"): Promise<ActionResult> {
  return guard(async () => {
    const user = await requireStaff(["admin", "project_manager"]);
    if (!isUuid(attachmentId)) return fail("Invalid file.");
    await db().update("attachments", { id: attachmentId }, { scan_status: status });
    await audit(user, `attachment.marked_${status}`, "attachment", attachmentId);
    return done();
  }) as Promise<ActionResult>;
}

export async function addTeamMemberAction(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  return guard(async () => {
    const user = await requireStaff();
    if (!can.manageTeam(user)) return fail("Only administrators can manage the team.");
    const email = z.email("Enter a valid email.").parse(String(form.get("email") ?? "").trim().toLowerCase());
    const role = z.enum(["admin", "project_manager", "team_member"]).parse(form.get("role")) as StaffRole;
    const profile = await ensureProfile(email, String(form.get("name") ?? "").trim() || null);
    const existing = await db().findOne("team_memberships", { profile_id: profile.id });
    if (existing) await db().update("team_memberships", { id: existing.id }, { role, active: true });
    else await db().insert("team_memberships", { profile_id: profile.id, role, active: true });
    await audit(user, "team.member_saved", "profile", profile.id, { role });
    revalidatePath("/admin/team");
    return done(`${email} can now sign in as ${role.replace("_", " ")}.`);
  }) as Promise<ActionResult>;
}

export async function setMemberActiveAction(profileId: string, active: boolean): Promise<ActionResult> {
  return guard(async () => {
    const user = await requireStaff();
    if (!can.manageTeam(user)) return fail("Only administrators can manage the team.");
    if (profileId === user.id) return fail("You can't deactivate yourself.");
    await db().update("team_memberships", { profile_id: profileId }, { active });
    await audit(user, active ? "team.member_activated" : "team.member_deactivated", "profile", profileId);
    revalidatePath("/admin/team");
    return done();
  }) as Promise<ActionResult>;
}

export async function saveSettingsAction(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  return guard(async () => {
    const user = await requireStaff();
    if (!can.editSettings(user)) return fail("Only administrators can change settings.");
    const text = (k: string) => String(form.get(k) ?? "").trim() || null;
    const listOf = (k: string) => String(form.get(k) ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
    const currencies = String(form.get("currencies") ?? "").toLowerCase().split(/[\s,]+/).filter(Boolean);
    const parsed = settingsSchema.parse({
      legalEntityName: text("legalEntityName"),
      contactEmail: text("contactEmail"),
      businessAddress: text("businessAddress"),
      responseTimeCommitment: text("responseTimeCommitment"),
      budgetRanges: listOf("budgetRanges"),
      currencies,
      defaultCurrency: String(form.get("defaultCurrency") ?? "").toLowerCase(),
      taxEnabled: form.get("taxEnabled") === "on",
      defaultTaxLabel: text("defaultTaxLabel"),
      defaultTaxRateBps: Math.round(Number(form.get("defaultTaxRate") ?? 0) * 100),
      quoteValidityDays: Number(form.get("quoteValidityDays") ?? 30),
      defaultRevisionTerms: text("defaultRevisionTerms"),
      defaultPaymentTerms: text("defaultPaymentTerms"),
      policiesApproved: form.get("policiesApproved") === "on",
    });
    if (!parsed.currencies.includes(parsed.defaultCurrency)) return fail("The default currency must be one of the enabled currencies.");
    await saveSettings(parsed, user.id);
    await audit(user, "settings.updated", "app_settings", "business");
    revalidatePath("/", "layout");
    return done("Settings saved.");
  }) as Promise<ActionResult>;
}
