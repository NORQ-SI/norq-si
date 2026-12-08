import Link from "next/link";
import { db, inList } from "@/lib/db";
import { listProjectsForStaff, requireStaff } from "@/lib/dal";
import { formatDate, formatMoney } from "@/lib/utils";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui/misc";

export const metadata = { title: "Quotes" };

export default async function Quotes() {
  const user = await requireStaff();
  const projects = await listProjectsForStaff(user);
  const versions = projects.length ? await db().findMany("quote_versions", { project_id: inList(projects.map((p) => p.id)) }, { orderBy: "created_at" }) : [];
  const ref = new Map(projects.map((p) => [p.id, p]));
  return (
    <div className="space-y-6">
      <PageHeader title="Quotes" description="Every proposal version, including drafts and superseded revisions." />
      {versions.length === 0 ? (
        <EmptyState title="No quotes yet">Open a project to prepare its first proposal.</EmptyState>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-silver bg-cloud text-xs text-slate-muted">
              <tr>
                {["Project", "Version", "Status", "Total", "Valid until", "Accepted"].map((h) => (
                  <th key={h} scope="col" className="px-4 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {versions.map((v) => (
                <tr key={v.id} className="border-b border-silver-soft last:border-0">
                  <td className="px-4 py-3">
                    <Link href={`/admin/projects/${v.project_id}#quote`} className="font-mono text-xs text-blue hover:underline">
                      {ref.get(v.project_id)?.reference}
                    </Link>
                    <span className="block max-w-[240px] truncate text-navy">{v.title}</span>
                  </td>
                  <td className="px-4 py-3">v{v.version}</td>
                  <td className="px-4 py-3">
                    <Badge tone={v.status === "accepted" ? "teal" : v.status === "sent" ? "blue" : "neutral"}>{v.status}</Badge>
                  </td>
                  <td className="px-4 py-3 tabular-nums">{formatMoney(v.total_minor, v.currency)}</td>
                  <td className="px-4 py-3 text-slate-muted">{formatDate(v.expires_at)}</td>
                  <td className="px-4 py-3 text-slate-muted">{formatDate(v.accepted_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
