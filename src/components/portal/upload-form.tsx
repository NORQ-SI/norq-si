"use client";

import { useActionState } from "react";
import { uploadAttachmentAction, type CustomerResult } from "@/app/actions/customer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";

export function UploadForm({ projectId }: { projectId: string }) {
  const [state, action, pending] = useActionState<CustomerResult, FormData>(uploadAttachmentAction.bind(null, projectId), null);
  return (
    <form action={action} className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <label htmlFor="upload" className="sr-only">
        Choose a file
      </label>
      <Input id="upload" name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md,.csv,.docx,.xlsx,.pptx" className="pt-2.5" />
      <Button type="submit" variant="secondary" disabled={pending}>
        Upload
      </Button>
      {state?.message && <p className={state.ok ? "text-sm text-teal" : "text-sm text-red-ink"}>{state.message}</p>}
    </form>
  );
}
