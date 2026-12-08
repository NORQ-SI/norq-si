import Link from "next/link";
import { listProjectsForStaff, requireStaff } from "@/lib/dal";
import { PROJECT_STATUSES } from "@/lib/db/types";
import { STATUS_LABEL, cn } from "@/lib/utils";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { Input } from "@/components/ui/field";
import { ProjectTable } from "@/components/admin/project-table";

export const metadata = { title: "Projects" };

export default async function AdminProjects({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const user = await requireStaff();
  const { status, q } = await searchParams;
  let projects = await listProjectsForStaff(user);
  if (status && (PROJECT_STATUSES as readonly string[]).includes(status)) projects = projects.filter((p) => p.status === status);
  const term = q?.trim().toLowerCase().slice(0, 100);
  if (term) projects = projects.filter((p) => [p.reference, p.title, p.customer_email, p.customer_name, p.company ?? ""].some((f) => f.toLowerCase().includes(term)));

  return (
    <div className="space-y-6">
      <PageHeader title="Projects" description="Review requests, prepare quotes and manage delivery." />
      <form className="flex gap-2" role="search">
        {status && <input type="hidden" name="status" value={status} />}
        <label htmlFor="q" className="sr-only">
          Search projects
        </label>
        <Input id="q" name="q" defaultValue={q} placeholder="Search by reference, customer or title" className="max-w-md" />
      </form>
      <nav aria-label="Filter by status" className="flex flex-wrap gap-1.5">
        {[undefined, ...PROJECT_STATUSES].map((s) => (
          <Link
            key={s ?? "all"}
            href={s ? `/admin/projects?status=${s}` : "/admin/projects"}
            aria-current={status === s ? "page" : undefined}
            className={cn("rounded-full border px-3 py-1 text-xs", status === s ? "border-navy bg-navy text-white" : "border-silver bg-white text-slate-deep hover:border-[#c8d4e3]")}
          >
            {s ? STATUS_LABEL[s] : "All"}
          </Link>
        ))}
      </nav>
      {projects.length ? <ProjectTable projects={projects} /> : <EmptyState title="No matching projects" />}
    </div>
  );
}
