"use server";

import { redirect } from "next/navigation";
import { submitProject, type SubmissionFieldErrors } from "@/lib/projects";
import { log } from "@/lib/log";

export type SubmitState = { errors: SubmissionFieldErrors; values: Record<string, string> } | null;

export async function submitProjectAction(_prev: SubmitState, form: FormData): Promise<SubmitState> {
  let ok = false;
  try {
    const res = await submitProject(form);
    if (!res.ok) {
      const values: Record<string, string> = {};
      for (const [k, v] of form.entries()) if (typeof v === "string" && k !== "privacyConsent") values[k] = v;
      return { errors: res.errors, values };
    }
    ok = true;
  } catch (e) {
    log.error("submitProject failed", e);
    return { errors: { form: "We could not submit your project just now. Please try again." }, values: {} };
  }
  if (ok) redirect("/submission-confirmed");
  return null;
}
