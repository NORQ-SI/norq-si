import Link from "next/link";
import { Card } from "@/components/ui/misc";
import { StatusBadge } from "./status-badge";
import { formatDate } from "@/lib/utils";

export function ProjectTable({ projects }: { projects: { id: string; reference: string; title: string; customer_name: string; customer_email: string; status: string; created_at: string }[] }) {
  return (
    <Card className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-silver bg-cloud text-xs text-slate-muted">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">Reference</th>
            <th scope="col" className="px-4 py-3 font-medium">Project</th>
            <th scope="col" className="px-4 py-3 font-medium">Customer</th>
            <th scope="col" className="px-4 py-3 font-medium">Status</th>
            <th scope="col" className="px-4 py-3 font-medium">Submitted</th>
          </tr>
        </thead>
        <tbody>
          {projects.map((p) => (
            <tr key={p.id} className="border-b border-silver-soft last:border-0 hover:bg-cloud/60">
              <td className="px-4 py-3 font-mono text-xs">
                <Link href={`/admin/projects/${p.id}`} className="font-medium text-blue hover:underline">
                  {p.reference}
                </Link>
              </td>
              <td className="max-w-[280px] truncate px-4 py-3 text-navy">{p.title}</td>
              <td className="px-4 py-3">
                <span className="block text-navy">{p.customer_name}</span>
                <span className="block text-xs text-slate-muted">{p.customer_email}</span>
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={p.status} />
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-slate-muted">{formatDate(p.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
