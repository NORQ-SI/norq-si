import Link from "next/link";
import { ArrowLeft, Download, ExternalLink, Receipt } from "lucide-react";
import { db } from "@/lib/db";
import { getProjectForCustomer } from "@/lib/dal";
import { loadProposal } from "@/lib/quotes";
import { paymentsMode } from "@/lib/payments";
import { assessmentSchema } from "@/lib/ai/schema";
import { features } from "@/lib/env";
import { STATUS_LABEL, formatDate, formatMoney } from "@/lib/utils";
import { StatusBadge } from "@/components/admin/status-badge";
import { ProposalView } from "@/components/portal/proposal-view";
import { MessageForm } from "@/components/portal/proposal-actions";
import { UploadForm } from "@/components/portal/upload-form";
import { AssessmentCard } from "@/components/workspace/assessment-card";
import { Card, Notice } from "@/components/ui/misc";

export const metadata = { title: "Project" };

const CUSTOMER_STEPS = ["submitted", "under_review", "quote_sent", "awaiting_payment", "paid", "in_progress", "completed"] as const;

export default async function CustomerProject({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { project } = await getProjectForCustomer(id);
  const [quote, messages, deliverables, payments, history, attachments] = await Promise.all([
    db().findOne("quotes", { project_id: project.id }),
    db().findMany("customer_messages", { project_id: project.id }, { orderBy: "created_at", ascending: true }),
    db().findMany("deliverables", { project_id: project.id }, { orderBy: "created_at" }),
    db().findMany("payments", { project_id: project.id, status: "paid" }),
    db().findMany("project_status_history", { project_id: project.id }, { orderBy: "created_at", ascending: true }),
    db().findMany("attachments", { project_id: project.id }, { orderBy: "created_at" }),
  ]);
  // Customers only ever see versions that were sent to them; drafts stay internal.
  let proposal = null;
  if (quote?.current_version_id) {
    const p = await loadProposal(project.id, quote.current_version_id);
    if (p.ok) proposal = p;
    else if (quote.accepted_version_id) {
      const acc = await loadProposal(project.id, quote.accepted_version_id);
      if (acc.ok) proposal = acc;
    }
  }
  const a = assessmentSchema.safeParse(project.assessment);
  const shownStatus = project.status === "quote_prepared" ? "under_review" : project.status;
  const stepIndex = Math.max(0, CUSTOMER_STEPS.indexOf(shownStatus as (typeof CUSTOMER_STEPS)[number]));
  const mode = paymentsMode();

  return (
    <div className="space-y-8">
      <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-slate-muted hover:text-navy">
        <ArrowLeft className="size-4" aria-hidden /> Your projects
      </Link>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="font-mono text-sm text-slate-muted">{project.reference}</p>
          <h1 className="mt-1 text-2xl font-semibold text-navy sm:text-[28px]">{project.title}</h1>
        </div>
        <StatusBadge status={project.status} customer />
      </div>

      {project.status !== "cancelled" && (
        <ol aria-label="Project progress" className="grid grid-cols-7 gap-1.5">
          {CUSTOMER_STEPS.map((s, i) => (
            <li key={s} className="space-y-2">
              <span className={`block h-1.5 rounded-full ${i <= stepIndex ? "bg-blue" : "bg-silver"}`} aria-hidden />
              <span className={`hidden text-xs sm:block ${i === stepIndex ? "font-medium text-navy" : "text-slate-muted"}`}>
                {STATUS_LABEL[s]}
                {i === stepIndex && <span className="sr-only"> (current)</span>}
              </span>
            </li>
          ))}
        </ol>
      )}
      {project.customer_status_note && <Notice tone="blue" title="Update from NORQ">{project.customer_status_note}</Notice>}
      {project.status === "awaiting_clarification" && <Notice tone="amber" title="We need a little more information">Please see our message below and reply here.</Notice>}

      {proposal && (
        <section aria-label="Proposal">
          <ProposalView
            project={project}
            version={proposal.version}
            items={proposal.items}
            latest={proposal.latest}
            refObj={{ projectId: project.id }}
            simulatedPayments={mode === "dev_simulated"}
            paymentsEnabled={mode !== "disabled"}
          />
        </section>
      )}

      {deliverables.length > 0 && (
        <Card className="p-5 sm:p-6">
          <h2 className="font-semibold text-navy">Deliverables</h2>
          <ul className="mt-4 space-y-2">
            {deliverables.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 rounded-lg border border-silver px-4 py-3">
                <span className="min-w-0">
                  <span className="block truncate font-medium text-navy">{d.title}</span>
                  {d.description && <span className="block truncate text-sm text-slate-muted">{d.description}</span>}
                </span>
                <a href={d.kind === "file" ? `/api/files/deliverables/${d.id}` : d.url!} target={d.kind === "link" ? "_blank" : undefined} rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-blue hover:underline">
                  {d.kind === "file" ? <Download className="size-4" aria-hidden /> : <ExternalLink className="size-4" aria-hidden />}
                  {d.kind === "file" ? "Download" : "Open"}
                </a>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="p-5 sm:p-6">
        <h2 className="font-semibold text-navy">Messages</h2>
        <ol className="mt-4 space-y-3">
          {messages.length === 0 && <li className="text-sm text-slate-muted">No messages yet. Our team will contact you here and by email.</li>}
          {messages.map((m) => (
            <li key={m.id} className={m.author_role === "staff" ? "mr-8 rounded-lg bg-blue-50 px-4 py-3" : "ml-8 rounded-lg bg-cloud px-4 py-3"}>
              <p className="text-xs text-slate-muted">
                {m.author_role === "staff" ? "NORQ team" : "You"} · {formatDate(m.created_at, true)}
              </p>
              <p className="mt-1 text-sm whitespace-pre-wrap text-slate-deep">{m.body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-5 border-t border-silver pt-5">
          <MessageForm refObj={{ projectId: project.id }} label="Message the NORQ team" />
        </div>
      </Card>

      {features.customerUploads && (
        <Card className="p-5 sm:p-6">
          <h2 className="font-semibold text-navy">Supporting documents</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {attachments.map((f) => (
              <li key={f.id} className="flex justify-between">
                <span>{f.file_name}</span>
                <span className="text-slate-muted">{f.scan_status === "pending" ? "Being checked" : f.scan_status === "clean" ? "Received" : "Rejected"}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4">
            <UploadForm projectId={project.id} />
          </div>
        </Card>
      )}

      {payments.length > 0 && (
        <Card className="p-5 sm:p-6">
          <h2 className="font-semibold text-navy">Payments and receipts</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3">
                <span>
                  {formatMoney(p.amount_minor, p.currency)} · paid {formatDate(p.paid_at)}
                </span>
                {p.receipt_url ? (
                  <a href={p.receipt_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-blue hover:underline">
                    <Receipt className="size-4" aria-hidden /> Receipt
                  </a>
                ) : (
                  <span className="text-slate-muted">{p.provider === "dev_simulated" ? "Simulated payment (development)" : "Receipt sent by email"}</span>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {a.success && (
        <details className="group">
          <summary className="cursor-pointer text-sm font-medium text-slate-deep">Your original request and preliminary assessment</summary>
          <div className="mt-4 space-y-4">
            <p className="rounded-xl bg-white p-4 text-[15px] whitespace-pre-wrap text-slate-deep ring-1 ring-silver">{project.original_prompt}</p>
            <AssessmentCard assessment={a.data} isSample={project.assessment_is_sample} />
          </div>
        </details>
      )}

      <section aria-label="Timeline" className="text-sm">
        <h2 className="font-semibold text-navy">Timeline</h2>
        <ol className="mt-3 space-y-1.5 text-slate-muted">
          {history
            .filter((h) => h.to_status !== "quote_prepared")
            .map((h) => (
              <li key={h.id}>
                {formatDate(h.created_at, true)} · <span className="text-slate-deep">{STATUS_LABEL[h.to_status]}</span>
              </li>
            ))}
        </ol>
      </section>
    </div>
  );
}
