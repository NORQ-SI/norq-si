import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { formatDate, formatMoney } from "@/lib/utils";
import { StatusBadge } from "@/components/admin/status-badge";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { buttonClass } from "@/components/ui/button";

export async function ProjectList() {
  const user = await requireUser();
  const projects = await db().findMany("projects", { customer_email: user.email }, { orderBy: "created_at" });
  return (
    <div className="space-y-6">
      <PageHeader
        title="Your projects"
        description="Proposals, progress and deliverables in one place."
        actions={
          <Link href="/#start" className={buttonClass({ size: "sm" })}>
            Start a new project
          </Link>
        }
      />
      {projects.length === 0 ? (
        <EmptyState title="No projects yet">
          <Link href="/#start" className="text-blue hover:underline">
            Describe what you&apos;d like to accomplish
          </Link>{" "}
          to get started.
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {projects.map((p) => (
            <li key={p.id}>
              <Link href={`/dashboard/projects/${p.id}`} className="group flex items-center gap-4 rounded-xl border border-silver bg-white p-5 transition-shadow hover:shadow-lift">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-xs text-slate-muted">{p.reference}</p>
                  <p className="mt-1 truncate font-medium text-navy">{p.title}</p>
                  <p className="mt-1 text-sm text-slate-muted">
                    Submitted {formatDate(p.created_at)}
                    {p.quoted_amount_minor && p.currency && p.proposal_status !== "draft" ? ` · ${formatMoney(p.quoted_amount_minor, p.currency)}` : ""}
                  </p>
                </div>
                <StatusBadge status={p.status} customer />
                <ArrowRight className="size-4 shrink-0 text-slate-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
