import Link from "next/link";
import { listProjectsForStaff, requireStaff } from "@/lib/dal";
import { formatDate } from "@/lib/utils";
import { Card, EmptyState, PageHeader } from "@/components/ui/misc";

export const metadata = { title: "Customers" };

export default async function Customers() {
  const user = await requireStaff();
  const projects = await listProjectsForStaff(user);
  const map = new Map<string, { name: string; email: string; company: string | null; projects: typeof projects; last: string }>();
  for (const p of projects) {
    const c = map.get(p.customer_email) ?? { name: p.customer_name, email: p.customer_email, company: p.company, projects: [], last: p.created_at };
    c.projects.push(p);
    if (p.created_at > c.last) c.last = p.created_at;
    map.set(p.customer_email, c);
  }
  const customers = [...map.values()].sort((a, b) => (a.last < b.last ? 1 : -1));
  return (
    <div className="space-y-6">
      <PageHeader title="Customers" description="Everyone who has submitted a project." />
      {customers.length === 0 ? (
        <EmptyState title="No customers yet" />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b border-silver bg-cloud text-xs text-slate-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Customer</th>
                <th scope="col" className="px-4 py-3 font-medium">Company</th>
                <th scope="col" className="px-4 py-3 font-medium">Projects</th>
                <th scope="col" className="px-4 py-3 font-medium">Last request</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.email} className="border-b border-silver-soft last:border-0">
                  <td className="px-4 py-3">
                    <span className="block text-navy">{c.name}</span>
                    <span className="block text-xs text-slate-muted">{c.email}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-deep">{c.company ?? "—"}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {c.projects.map((p) => (
                        <Link key={p.id} href={`/admin/projects/${p.id}`} className="font-mono text-xs text-blue hover:underline">
                          {p.reference}
                        </Link>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-muted">{formatDate(c.last)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
