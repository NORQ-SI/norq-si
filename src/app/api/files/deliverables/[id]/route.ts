import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { customerOwnsProject, isUuid, staffCanAccessProject } from "@/lib/dal";
import { readForDownload } from "@/lib/storage";
import { audit } from "@/lib/audit";

/** Authorized download: owner customer or permitted staff only. Short-lived signed URL in production. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const d = isUuid(id) ? await db().findOne("deliverables", { id }) : null;
  const project = d ? await db().findOne("projects", { id: d.project_id }) : null;
  if (!d || !project || d.kind !== "file" || !d.storage_path || !(customerOwnsProject(user, project) || (await staffCanAccessProject(user, project))))
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  await audit(user, "deliverable.downloaded", "deliverable", d.id);
  const file = await readForDownload(d.storage_path, d.file_name ?? "download");
  if ("redirect" in file) return NextResponse.redirect(file.redirect, { headers: { "Cache-Control": "no-store" } });
  return new NextResponse(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${(d.file_name ?? "download").replace(/[^\w.\- ]/g, "_")}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
