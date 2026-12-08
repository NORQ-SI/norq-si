"use server";

import { clearPreview, refinePreview, startPreview, type PreviewResult } from "@/lib/preview";
import { log } from "@/lib/log";

export async function startPreviewAction(prompt: string): Promise<PreviewResult> {
  try {
    return await startPreview(prompt);
  } catch (e) {
    log.error("startPreview failed", e);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

export async function refinePreviewAction(text: string): Promise<PreviewResult> {
  try {
    return await refinePreview(text);
  } catch (e) {
    log.error("refinePreview failed", e);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

export async function resetPreviewAction() {
  await clearPreview();
}
