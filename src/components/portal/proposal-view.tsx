import { CircleCheck, Clock } from "lucide-react";
import type { Project, QuoteItem, QuoteVersion } from "@/lib/db/types";
import { proposalState } from "@/lib/quotes";
import { formatDate, formatMoney } from "@/lib/utils";
import { Badge, Notice } from "@/components/ui/misc";
import { AcceptButton, MessageForm, PayButton } from "./proposal-actions";

export function ProposalView({
  project,
  version,
  items,
  latest,
  refObj,
  simulatedPayments,
  paymentsEnabled,
}: {
  project: Pick<Project, "reference" | "payment_status" | "customer_name">;
  version: QuoteVersion;
  items: QuoteItem[];
  latest: boolean;
  refObj: { token?: string; projectId?: string };
  simulatedPayments: boolean;
  paymentsEnabled: boolean;
}) {
  const state = proposalState(version, latest);
  const total = formatMoney(version.total_minor, version.currency);
  const paid = project.payment_status === "paid";

  return (
    <article className="overflow-hidden rounded-2xl border border-silver bg-white shadow-card" aria-labelledby="proposal-title">
      <header className="border-b border-silver bg-navy px-6 py-6 text-white sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-sm text-[#b8c4d6]">
            {project.reference} · Version {version.version}
          </p>
          {paid ? <Badge tone="teal">Paid</Badge> : state === "accepted" ? <Badge tone="teal">Accepted</Badge> : state === "open" ? <Badge tone="blue">Awaiting your review</Badge> : <Badge tone="amber">{state === "expired" ? "Expired" : "Superseded"}</Badge>}
        </div>
        <h1 id="proposal-title" className="mt-3 text-2xl font-semibold sm:text-[28px]">
          {version.title}
        </h1>
        <p className="mt-2 text-sm text-[#b8c4d6]">Prepared for {project.customer_name} · Valid until {formatDate(version.expires_at)}</p>
      </header>

      <div className="space-y-8 px-6 py-7 sm:px-8">
        {state === "superseded" && <Notice tone="amber" title="A newer version of this proposal is available">Please use the most recent link we emailed you.</Notice>}
        {state === "expired" && !paid && <Notice tone="amber" title="This proposal has expired">Send us a message below and we&apos;ll prepare an updated proposal.</Notice>}

        <section>
          <h2 className="text-sm font-semibold tracking-wide text-slate-muted uppercase">Scope of work</h2>
          <p className="mt-3 text-[15px] leading-relaxed whitespace-pre-wrap text-slate-deep">{version.scope}</p>
        </section>

        <div className="grid gap-8 sm:grid-cols-2">
          <section>
            <h2 className="text-sm font-semibold tracking-wide text-slate-muted uppercase">Deliverables</h2>
            <ul className="mt-3 space-y-2 text-[15px] text-slate-deep">
              {version.deliverables.map((d) => (
                <li key={d} className="flex gap-2.5">
                  <CircleCheck className="mt-0.5 size-4 shrink-0 text-teal" aria-hidden />
                  {d}
                </li>
              ))}
            </ul>
          </section>
          {version.exclusions.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold tracking-wide text-slate-muted uppercase">Not included</h2>
              <ul className="mt-3 space-y-2 text-[15px] text-slate-deep">
                {version.exclusions.map((d) => (
                  <li key={d}>· {d}</li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <section>
          <h2 className="text-sm font-semibold tracking-wide text-slate-muted uppercase">Investment</h2>
          <div className="mt-3 overflow-hidden rounded-xl border border-silver">
            <table className="w-full text-left text-[15px]">
              <caption className="sr-only">Price breakdown</caption>
              <tbody>
                {version.pricing_mode === "itemized" ? (
                  items.map((i) => (
                    <tr key={i.id} className="border-b border-silver-soft">
                      <td className="px-4 py-3 text-slate-deep">
                        {i.description}
                        {i.quantity > 1 && <span className="text-slate-muted"> × {i.quantity}</span>}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatMoney(i.amount_minor, version.currency)}</td>
                    </tr>
                  ))
                ) : (
                  <tr className="border-b border-silver-soft">
                    <td className="px-4 py-3 text-slate-deep">Fixed project price</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatMoney(version.subtotal_minor, version.currency)}</td>
                  </tr>
                )}
                {version.tax_minor > 0 && (
                  <tr className="border-b border-silver-soft text-slate-muted">
                    <td className="px-4 py-3">
                      {version.tax_label} ({version.tax_rate_bps / 100}%)
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatMoney(version.tax_minor, version.currency)}</td>
                  </tr>
                )}
                <tr className="bg-cloud font-semibold text-navy">
                  <td className="px-4 py-3.5">Total</td>
                  <td className="px-4 py-3.5 text-right text-lg tabular-nums" data-testid="proposal-total">
                    {total}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <dl className="grid gap-5 text-[15px] sm:grid-cols-3">
          <div>
            <dt className="flex items-center gap-1.5 text-sm text-slate-muted">
              <Clock className="size-3.5" aria-hidden /> Estimated timeline
            </dt>
            <dd className="mt-1 text-navy">{version.timeline}</dd>
          </div>
          {version.revision_terms && (
            <div>
              <dt className="text-sm text-slate-muted">Revisions</dt>
              <dd className="mt-1 whitespace-pre-wrap text-navy">{version.revision_terms}</dd>
            </div>
          )}
          {version.payment_terms && (
            <div>
              <dt className="text-sm text-slate-muted">Payment terms</dt>
              <dd className="mt-1 whitespace-pre-wrap text-navy">{version.payment_terms}</dd>
            </div>
          )}
        </dl>

        <div className="border-t border-silver pt-7">
          {paid ? (
            <Notice tone="teal" title="Payment received">Thank you. Your project is scheduled for execution and you&apos;ll see progress in your workspace.</Notice>
          ) : state === "open" ? (
            <AcceptButton refObj={refObj} total={total} />
          ) : state === "accepted" ? (
            paymentsEnabled ? (
              <PayButton refObj={refObj} total={total} simulated={simulatedPayments} />
            ) : (
              <Notice title="Proposal accepted">Online payment isn&apos;t available yet. Our team will contact you to arrange payment.</Notice>
            )
          ) : null}
        </div>

        {!paid && (
          <div className="rounded-xl bg-cloud p-5">
            <MessageForm refObj={refObj} />
          </div>
        )}
      </div>
    </article>
  );
}
