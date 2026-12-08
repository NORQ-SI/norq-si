import Link from "next/link";
import { ArrowLeft, Download, ExternalLink } from "lucide-react";
import { db, inList } from "@/lib/db";
import { can, getProjectForStaff } from "@/lib/dal";
import { getQuoteBundle, type QuoteInput } from "@/lib/quotes";
import { getSettings } from "@/lib/settings";
import { assessmentSchema } from "@/lib/ai/schema";
import { PROJECT_STATUSES } from "@/lib/db/types";
import { STATUS_LABEL, formatDate, formatMoney, minorUnitFactor } from "@/lib/utils";
import { AssessmentCard } from "@/components/workspace/assessment-card";
import { ActionForm } from "@/components/admin/action-form";
import { QuoteEditor } from "@/components/admin/quote-editor";
import { PaymentBadge, StatusBadge } from "@/components/admin/status-badge";
import { Badge, Card, DevLabel } from "@/components/ui/misc";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { addDeliverableAction, addNoteAction, assignAction, saveQuoteAction, sendQuoteAction, staffMessageAction, updateStatusAction } from "@/app/actions/admin";

export const metadata = { title: "Project" };

function daysFromNow(days: number) {
  return new Date(Date.now() + days * 86400_000).toISOString().slice(0, 10);
}

function Panel({ title, children, actions, id }: { title: string; children: React.ReactNode; actions?: React.ReactNode; id?: string }) {
  return (
    <Card className="p-5" id={id}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-semibold text-navy">{title}</h2>
        {actions}
      </div>
      {children}
    </Card>
  );
}

export default async function AdminProject({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, project } = await getProjectForStaff(id);
  const [settings, bundle, notes, messages, history, payments, deliverables, attachments, conversation, members] = await Promise.all([
    getSettings(),
    getQuoteBundle(project.id),
    db().findMany("internal_notes", { project_id: project.id }, { orderBy: "created_at" }),
    db().findMany("customer_messages", { project_id: project.id }, { orderBy: "created_at", ascending: true }),
    db().findMany("project_status_history", { project_id: project.id }, { orderBy: "created_at" }),
    db().findMany("payments", { project_id: project.id }, { orderBy: "created_at" }),
    db().findMany("deliverables", { project_id: project.id }, { orderBy: "created_at" }),
    db().findMany("attachments", { project_id: project.id }, { orderBy: "created_at" }),
    db().findOne("project_conversations", { project_id: project.id }),
    db().findMany("team_memberships", { active: true }),
  ]);
  const people = members.length ? await db().findMany("profiles", { id: inList(members.map((m) => m.profile_id)) }) : [];
  const nameOf = (pid: string | null) => (pid ? (people.find((p) => p.id === pid)?.full_name ?? people.find((p) => p.id === pid)?.email ?? "Team member") : "Customer");
  const assessment = assessmentSchema.safeParse(project.assessment);
  const refinements = (conversation?.turns ?? []).filter((t) => t.role === "customer").slice(1);

  const current = bundle.versions.find((v) => v.id === bundle.quote?.current_version_id) ?? null;
  const draft = current?.status === "draft" ? current : null;
  const base = draft ?? current;
  const a = assessment.success ? assessment.data : null;
  const expires = daysFromNow(settings.quoteValidityDays);
  const defaults: QuoteInput = base
    ? {
        title: base.title,
        scope: base.scope,
        deliverables: base.deliverables.join("\n"),
        exclusions: base.exclusions.join("\n"),
        pricingMode: base.pricing_mode,
        currency: base.currency,
        fixedAmount: base.pricing_mode === "fixed" ? String(base.subtotal_minor / minorUnitFactor(base.currency)) : "",
        items: (bundle.items.get(base.id) ?? []).map((i) => ({ description: i.description, quantity: i.quantity, unitAmount: String(i.unit_amount_minor / minorUnitFactor(base.currency)) })),
        taxLabel: base.tax_label ?? settings.defaultTaxLabel ?? "",
        taxRatePercent: base.tax_rate_bps / 100,
        timeline: base.timeline,
        revisionTerms: base.revision_terms ?? "",
        paymentTerms: base.payment_terms ?? "",
        expiresOn: draft ? base.expires_at.slice(0, 10) : expires,
      }
    : {
        title: project.title,
        scope: a ? `${a.recommendedSolution}\n\n${a.implementationApproach.map((s, i) => `${i + 1}. ${s}`).join("\n")}` : "",
        deliverables: (a?.deliverables ?? []).join("\n"),
        exclusions: "",
        pricingMode: "fixed",
        currency: settings.defaultCurrency,
        fixedAmount: "",
        items: [],
        taxLabel: settings.defaultTaxLabel ?? "",
        taxRatePercent: settings.taxEnabled ? settings.defaultTaxRateBps / 100 : 0,
        timeline: "",
        revisionTerms: settings.defaultRevisionTerms ?? "",
        paymentTerms: settings.defaultPaymentTerms ?? "",
        expiresOn: expires,
      };

  return (
    <div className="space-y-6">
      <Link href="/admin/projects" className="inline-flex items-center gap-1.5 text-sm text-slate-muted hover:text-navy">
        <ArrowLeft className="size-4" aria-hidden /> Projects
      </Link>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="font-mono text-sm text-slate-muted">{project.reference}</p>
          <h1 className="mt-1 text-2xl font-semibold text-navy">{project.title}</h1>
          <p className="mt-1 text-sm text-slate-muted">Submitted {formatDate(project.created_at, true)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={project.status} />
          <Badge>Proposal: {project.proposal_status}</Badge>
          <PaymentBadge status={project.payment_status} />
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-6">
          <Panel title="Original request">
            <p className="text-[15px] leading-relaxed whitespace-pre-wrap text-slate-deep">{project.original_prompt}</p>
            {refinements.length > 0 && (
              <div className="mt-4 space-y-2 border-t border-silver pt-4">
                <p className="text-sm font-medium text-navy">Refinements</p>
                {refinements.map((r, i) => (
                  <p key={i} className="rounded-lg bg-cloud px-3 py-2 text-sm whitespace-pre-wrap text-slate-deep">
                    {r.content}
                  </p>
                ))}
              </div>
            )}
            {project.additional_requirements && (
              <div className="mt-4 border-t border-silver pt-4">
                <p className="text-sm font-medium text-navy">Additional requirements</p>
                <p className="mt-1 text-sm whitespace-pre-wrap text-slate-deep">{project.additional_requirements}</p>
              </div>
            )}
          </Panel>

          {a ? (
            <div>
              {project.assessment_is_sample && (
                <div className="mb-2">
                  <DevLabel>Development sample assessment</DevLabel>
                </div>
              )}
              <AssessmentCard assessment={a} isSample={project.assessment_is_sample} label="Customer's preliminary assessment" />
            </div>
          ) : (
            <Panel title="Assessment">
              <p className="text-sm text-slate-muted">No assessment was generated for this request.</p>
            </Panel>
          )}

          <Panel title="Proposal" id="quote">
            {bundle.versions.length > 0 && (
              <div className="mb-5 overflow-x-auto rounded-lg border border-silver">
                <table className="w-full min-w-[480px] text-left text-sm">
                  <caption className="sr-only">Quote versions</caption>
                  <thead className="bg-cloud text-xs text-slate-muted">
                    <tr>
                      <th scope="col" className="px-3 py-2 font-medium">Version</th>
                      <th scope="col" className="px-3 py-2 font-medium">Status</th>
                      <th scope="col" className="px-3 py-2 font-medium">Total</th>
                      <th scope="col" className="px-3 py-2 font-medium">Valid until</th>
                      <th scope="col" className="px-3 py-2 font-medium">Sent</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bundle.versions.map((v) => (
                      <tr key={v.id} className="border-t border-silver-soft">
                        <td className="px-3 py-2">v{v.version}</td>
                        <td className="px-3 py-2">
                          <Badge tone={v.status === "accepted" ? "teal" : v.status === "sent" ? "blue" : "neutral"}>{v.status}</Badge>
                        </td>
                        <td className="px-3 py-2 tabular-nums">{formatMoney(v.total_minor, v.currency)}</td>
                        <td className="px-3 py-2">{formatDate(v.expires_at)}</td>
                        <td className="px-3 py-2">{formatDate(v.sent_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {["paid", "in_progress", "awaiting_feedback", "completed", "cancelled"].includes(project.status) ? (
              <p className="text-sm text-slate-muted">This project is past the quoting stage.</p>
            ) : (
              <>
                <p className="mb-4 text-sm text-slate-muted">
                  {draft ? `Editing draft v${draft.version}.` : current ? `Saving creates a new version (v${current.version + 1}). The customer must accept the latest sent version.` : "Create the first proposal for this project."}
                </p>
                <QuoteEditor
                  defaults={defaults}
                  currencies={settings.currencies}
                  taxEnabled={settings.taxEnabled}
                  hasDraft={Boolean(draft)}
                  canEdit={can.manageQuotes(user)}
                  save={saveQuoteAction.bind(null, project.id)}
                  send={sendQuoteAction.bind(null, project.id)}
                />
              </>
            )}
          </Panel>

          <Panel title="Messages with customer">
            <ol className="mb-4 space-y-3">
              {messages.length === 0 && <li className="text-sm text-slate-muted">No messages yet.</li>}
              {messages.map((m) => (
                <li key={m.id} className={m.author_role === "staff" ? "ml-8 rounded-lg bg-blue-50 px-3 py-2" : "mr-8 rounded-lg bg-cloud px-3 py-2"}>
                  <p className="text-xs text-slate-muted">
                    {m.author_role === "staff" ? nameOf(m.author_id) : project.customer_name} · {formatDate(m.created_at, true)}
                  </p>
                  <p className="mt-1 text-sm whitespace-pre-wrap text-slate-deep">{m.body}</p>
                </li>
              ))}
            </ol>
            <ActionForm action={staffMessageAction.bind(null, project.id)} submitLabel="Send to customer" resetOnSuccess>
              <Field id="msg" label="Message (visible to the customer)">
                <Textarea id="msg" name="body" rows={3} maxLength={5000} />
              </Field>
            </ActionForm>
          </Panel>

          <Panel title="Deliverables">
            <ul className="mb-4 space-y-2">
              {deliverables.length === 0 && <li className="text-sm text-slate-muted">No deliverables yet.</li>}
              {deliverables.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 rounded-lg border border-silver px-3 py-2">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-navy">{d.title}</span>
                    {d.description && <span className="block truncate text-xs text-slate-muted">{d.description}</span>}
                  </span>
                  <a href={d.kind === "file" ? `/api/files/deliverables/${d.id}` : d.url!} target={d.kind === "link" ? "_blank" : undefined} rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-blue hover:underline">
                    {d.kind === "file" ? <Download className="size-4" aria-hidden /> : <ExternalLink className="size-4" aria-hidden />}
                    {d.kind === "file" ? "Download" : "Open"}
                  </a>
                </li>
              ))}
            </ul>
            <ActionForm action={addDeliverableAction.bind(null, project.id)} submitLabel="Add deliverable" resetOnSuccess submitVariant="secondary">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field id="d-title" label="Title">
                  <Input id="d-title" name="title" />
                </Field>
                <Field id="d-desc" label="Description" optional>
                  <Input id="d-desc" name="description" />
                </Field>
                <Field id="d-url" label="Link (https)" optional>
                  <Input id="d-url" name="url" inputMode="url" placeholder="https://" />
                </Field>
                <Field id="d-file" label="Or upload a file" optional hint="PDF, images, Office files, CSV, TXT or ZIP. Max 50 MB.">
                  <Input id="d-file" name="file" type="file" className="pt-2.5" />
                </Field>
              </div>
            </ActionForm>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Customer">
            <dl className="space-y-2.5 text-sm">
              {[
                ["Name", project.customer_name],
                ["Email", project.customer_email],
                ["Company", project.company],
                ["Website", project.website],
                ["Phone", project.phone],
                ["Desired deadline", project.desired_deadline],
                ["Budget range", project.budget_range],
                ["Marketing consent", project.marketing_consent ? "Yes" : "No"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-slate-muted">{k}</dt>
                  <dd className="text-right break-all text-navy">{v || "—"}</dd>
                </div>
              ))}
            </dl>
          </Panel>

          <Panel title="Status">
            <ActionForm action={updateStatusAction.bind(null, project.id)} submitLabel="Update status">
              <Field id="status" label="Customer-visible status">
                <Select id="status" name="status" defaultValue={project.status}>
                  {PROJECT_STATUSES.map((s) => (
                    <option key={s} value={s} disabled={s === "paid"}>
                      {STATUS_LABEL[s]}
                      {s === "paid" ? " (set by verified payment)" : ""}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field id="note" label="Note for the customer" optional>
                <Textarea id="note" name="note" rows={2} defaultValue={project.customer_status_note ?? ""} />
              </Field>
              <label className="flex items-center gap-2 text-sm text-slate-deep">
                <input type="checkbox" name="notify" defaultChecked className="size-4 accent-blue" /> Email the customer
              </label>
            </ActionForm>
          </Panel>

          <Panel title="Assignment">
            {can.assign(user) ? (
              <ActionForm action={assignAction.bind(null, project.id)} submitLabel="Save" submitVariant="secondary">
                <Field id="assignee" label="Assigned to">
                  <Select id="assignee" name="assignee" defaultValue={project.assigned_to ?? ""}>
                    <option value="">Unassigned</option>
                    {people.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.full_name ?? p.email}
                      </option>
                    ))}
                  </Select>
                </Field>
              </ActionForm>
            ) : (
              <p className="text-sm text-slate-deep">{project.assigned_to ? nameOf(project.assigned_to) : "Unassigned"}</p>
            )}
          </Panel>

          <Panel title="Internal notes" actions={<Badge tone="amber">Staff only</Badge>}>
            <ul className="mb-4 space-y-3">
              {notes.length === 0 && <li className="text-sm text-slate-muted">No notes yet.</li>}
              {notes.map((n) => (
                <li key={n.id} className="rounded-lg bg-amber-50/60 px-3 py-2">
                  <p className="text-xs text-slate-muted">
                    {nameOf(n.author_id)} · {formatDate(n.created_at, true)}
                  </p>
                  <p className="mt-1 text-sm whitespace-pre-wrap text-slate-deep">{n.body}</p>
                </li>
              ))}
            </ul>
            <ActionForm action={addNoteAction.bind(null, project.id)} submitLabel="Add note" submitVariant="secondary" resetOnSuccess>
              <Field id="note-body" label="New note">
                <Textarea id="note-body" name="body" rows={3} />
              </Field>
            </ActionForm>
          </Panel>

          <Panel title="Payments">
            {payments.length === 0 ? (
              <p className="text-sm text-slate-muted">No checkout sessions yet.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {payments.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2">
                    <span className="tabular-nums">{formatMoney(p.amount_minor, p.currency)}</span>
                    <span className="flex items-center gap-2">
                      {p.provider === "dev_simulated" && <DevLabel>Simulated</DevLabel>}
                      <PaymentBadge status={p.status} />
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          {attachments.length > 0 && (
            <Panel title="Attachments">
              <ul className="space-y-2 text-sm">
                {attachments.map((f) => (
                  <li key={f.id} className="flex justify-between gap-2">
                    <span className="truncate">{f.file_name}</span>
                    <Badge tone={f.scan_status === "clean" ? "teal" : f.scan_status === "rejected" ? "red" : "amber"}>{f.scan_status}</Badge>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          <Panel title="History">
            <ol className="space-y-2 text-sm">
              {history.map((h) => (
                <li key={h.id} className="flex justify-between gap-3">
                  <span className="text-navy">{STATUS_LABEL[h.to_status]}</span>
                  <span className="text-slate-muted">{formatDate(h.created_at, true)}</span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>
    </div>
  );
}
