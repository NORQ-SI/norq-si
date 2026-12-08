import Link from "next/link";
import { db } from "@/lib/db";
import { can, listProjectsForStaff, requireStaff } from "@/lib/dal";
import { formatMoney } from "@/lib/utils";
import { Card, EmptyState, Notice, PageHeader } from "@/components/ui/misc";
import { ProjectTable } from "@/components/admin/project-table";

export const metadata = { title: "Overview" };

export default async function AdminOverview({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireStaff();
  const { denied } = await searchParams;
  const projects = await listProjectsForStaff(user);
  const count = (...s: string[]) => projects.filter((p) => s.includes(p.status)).length;
  const stats = [
    { label: "Total requests", value: projects.length },
    { label: "Awaiting review", value: count("submitted", "under_review", "awaiting_clarification") },
    { label: "Quotes awaiting acceptance", value: count("quote_sent") },
    { label: "Confirmed paid", value: count("paid") },
    { label: "Active", value: count("in_progress", "awaiting_feedback") },
    { label: "Completed", value: count("completed") },
  ];
  let revenue: string | null = null;
  if (can.viewRevenue(user)) {
    const paid = await db().findMany("payments", { status: "paid" });
    const byCurrency = new Map<string, number>();
    for (const p of paid) byCurrency.set(p.currency, (byCurrency.get(p.currency) ?? 0) + p.amount_minor);
    revenue = byCurrency.size ? Array.from(byCurrency, ([c, v]) => formatMoney(v, c)).join(" · ") : formatMoney(0, "eur");
  }
  const recent = projects.slice(0, 8);

  return (
    <div className="space-y-8">
      <PageHeader title="Overview" description={user.role === "team_member" ? "Projects assigned to you." : "All incoming requests and active work."} />
      {denied && <Notice tone="amber">You don&apos;t have permission to open that page.</Notice>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-4">
            <p className="text-sm text-slate-muted">{s.label}</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums text-navy">{s.value}</p>
          </Card>
        ))}
        {revenue !== null && (
          <Card className="col-span-2 p-4 md:col-span-1 xl:col-span-2">
            <p className="text-sm text-slate-muted">Revenue from verified payments</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums text-navy" data-testid="revenue">
              {revenue}
            </p>
          </Card>
        )}
      </div>
      <section aria-labelledby="recent">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="recent" className="text-lg font-semibold text-navy">
            Recent requests
          </h2>
          <Link href="/admin/projects" className="text-sm font-medium text-blue hover:underline">
            All projects
          </Link>
        </div>
        {recent.length === 0 ? (
          <EmptyState title="No requests yet">New project submissions will appear here.</EmptyState>
        ) : (
          <ProjectTable projects={recent} />
        )}
      </section>
    </div>
  );
}

