import type { Metadata } from "next";
import { Workspace } from "@/components/workspace/workspace";
import { getPreviewState } from "@/lib/preview";
import { env } from "@/lib/env";

export const metadata: Metadata = { title: "Workspace", robots: { index: false, follow: false } };

export default async function WorkspacePage() {
  const initial = await getPreviewState();
  return <Workspace initial={initial} maxChars={env.ai.maxPromptChars} />;
}
