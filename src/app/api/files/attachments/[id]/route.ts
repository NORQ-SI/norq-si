import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { isUuid, staffCanAccessProject } from "@/lib/dal";
import { readForDownload } from "@/lib/storage";

/** Staff-only download of customer uploads, and only after they are marked clean. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  if (!user?.isStaff) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const f = isUuid(id) ? await db().findOne("attachments", { id }) : null;
  const project = f ? await db().findOne("projects", { id: f.project_id }) : null;
  if (!f || !project || !(await staffCanAccessProject(user, project))) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (f.scan_status !== "clean") return NextResponse.json({ error: "quarantined" }, { status: 423 });
  const file = await readForDownload(f.storage_path, f.file_name);
  if ("redirect" in file) return NextResponse.redirect(file.redirect);
  return new NextResponse(new Uint8Array(file.bytes), {
    headers: { "Content-Type": "application/octet-stream", "Content-Disposition": `attachment; filename="${f.file_name.replace(/[^\w.\- ]/g, "_")}"`, "Cache-Control": "private, no-store" },
  });
}
