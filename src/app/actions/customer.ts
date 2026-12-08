"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { customerOwnsProject, isUuid } from "@/lib/dal";
import { getCurrentUser } from "@/lib/auth/session";
import { acceptProposal, addCustomerMessage, loadProposal, QuoteError, resolveProposalToken, type ProposalAccess } from "@/lib/quotes";
import { createCheckout, PaymentError } from "@/lib/payments";
import { rateLimit } from "@/lib/rate-limit";
import { features, env } from "@/lib/env";
import { audit } from "@/lib/audit";
import { FileRejected, putFile, validateFile } from "@/lib/storage";
import { log } from "@/lib/log";

export type CustomerResult = { ok: boolean; message?: string } | null;

/** Resolve proposal access by secure link token OR by signed-in ownership. */
async function access(ref: { token?: string; projectId?: string }): Promise<Extract<ProposalAccess, { ok: true }> | null> {
  if (ref.token) {
    const a = await resolveProposalToken(ref.token);
    return a.ok ? a : null;
  }
  if (ref.projectId && isUuid(ref.projectId)) {
    const user = await getCurrentUser();
    const project = await db().findOne("projects", { id: ref.projectId });
    if (!user || !project || !customerOwnsProject(user, project)) return null;
    const quote = await db().findOne("quotes", { project_id: project.id });
    if (!quote?.current_version_id) return null;
    const a = await loadProposal(project.id, quote.current_version_id);
    return a.ok ? a : null;
  }
  return null;
}

const where = (ref: { token?: string; projectId?: string }) => (ref.token ? `/proposal/${ref.token}` : `/dashboard/projects/${ref.projectId}`);

export async function acceptProposalAction(ref: { token?: string; projectId?: string }): Promise<CustomerResult> {
  const a = await access(ref);
  if (!a) return { ok: false, message: "This proposal is no longer available." };
  try {
    await acceptProposal(a, a.project.customer_email);
  } catch (e) {
    if (e instanceof QuoteError) return { ok: false, message: e.message };
    log.error("accept failed", e);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
  revalidatePath(where(ref));
  return { ok: true };
}

export async function checkoutAction(ref: { token?: string; projectId?: string }): Promise<CustomerResult> {
  if (!(await rateLimit("checkout", 20)).ok) return { ok: false, message: "Too many attempts. Please wait a moment." };
  const a = await access(ref);
  if (!a) return { ok: false, message: "This proposal is no longer available." };
  let url: string;
  try {
    ({ url } = await createCheckout(a));
  } catch (e) {
    if (e instanceof PaymentError) return { ok: false, message: e.message };
    log.error("checkout failed", e);
    return { ok: false, message: "We could not start checkout. Please try again." };
  }
  redirect(url);
}

export async function customerMessageAction(ref: { token?: string; projectId?: string }, _prev: CustomerResult, form: FormData): Promise<CustomerResult> {
  if (!(await rateLimit("message", 30)).ok) return { ok: false, message: "Too many messages. Please try again later." };
  let project;
  if (ref.token) project = (await access(ref))?.project;
  else if (ref.projectId && isUuid(ref.projectId)) {
    const user = await getCurrentUser();
    const p = await db().findOne("projects", { id: ref.projectId });
    if (user && p && customerOwnsProject(user, p)) project = p;
  }
  if (!project) return { ok: false, message: "This project is not available." };
  try {
    const user = await getCurrentUser();
    await addCustomerMessage(project, String(form.get("body") ?? ""), user?.id ?? null);
  } catch (e) {
    if (e instanceof QuoteError) return { ok: false, message: e.message };
    throw e;
  }
  revalidatePath(where(ref));
  return { ok: true, message: "Message sent. Our team will reply here and by email." };
}

/** Customer supporting documents. Disabled unless scanning/quarantine is configured. */
export async function uploadAttachmentAction(projectId: string, _prev: CustomerResult, form: FormData): Promise<CustomerResult> {
  if (!features.customerUploads) return { ok: false, message: "File uploads are not available yet." };
  const user = await getCurrentUser();
  const project = isUuid(projectId) ? await db().findOne("projects", { id: projectId }) : null;
  if (!user || !project || !customerOwnsProject(user, project)) return { ok: false, message: "This project is not available." };
  if (!(await rateLimit("upload", 20)).ok) return { ok: false, message: "Too many uploads. Please try again later." };
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Choose a file to upload." };
  try {
    const bytes = await validateFile(file, { maxBytes: env.uploads.maxBytes });
    const key = await putFile(`attachments/${project.id}`, file.name, bytes, file.type);
    const row = await db().insert("attachments", { project_id: project.id, uploaded_by: user.id, storage_path: key, file_name: file.name.slice(0, 200), mime_type: file.type, size_bytes: file.size, scan_status: "pending" });
    await audit(user, "attachment.uploaded", "attachment", row.id);
  } catch (e) {
    if (e instanceof FileRejected) return { ok: false, message: e.message };
    log.error("upload failed", e);
    return { ok: false, message: "Upload failed. Please try again." };
  }
  revalidatePath(`/dashboard/projects/${projectId}`);
  return { ok: true, message: "Uploaded. Files are reviewed before our team opens them." };
}
