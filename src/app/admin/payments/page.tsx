import Link from "next/link";
import { db } from "@/lib/db";
import { can, requireStaff } from "@/lib/dal";
import { formatDate, formatMoney } from "@/lib/utils";
import { Card, DevLabel, EmptyState, Notice, PageHeader } from "@/components/ui/misc";
import { PaymentBadge } from "@/components/admin/status-badge";
import { paymentsMode } from "@/lib/payments";

export const metadata = { title: "Payments" };

export default async function Payments() {
  const user = await requireStaff();
  if (!can.viewRevenue(user)) return <Notice tone="amber">Payments are visible to administrators and project managers.</Notice>;
  const payments = await db().findMany("payments", {}, { orderBy: "created_at" });
  const projects = new Map((await db().findMany("projects")).map((p) => [p.id, p]));
  const mode = paymentsMode();
  return (
    <div className="space-y-6">
      <PageHeader title="Payments" description="Checkout sessions and verified payments. A payment is only marked paid after server-side verification." />
      {mode !== "stripe" && <Notice tone="amber">{mode === "dev_simulated" ? "Stripe is not configured. Checkout uses the clearly labelled development simulator." : "Payments are disabled until Stripe is configured."}</Notice>}
      {payments.length === 0 ? (
        <EmptyState title="No payments yet" />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-silver bg-cloud text-xs text-slate-muted">
              <tr>
                {["Project", "Amount", "Status", "Created", "Paid", "Receipt"].map((h) => (
                  <th key={h} scope="col" className="px-4 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-b border-silver-soft last:border-0">
                  <td className="px-4 py-3">
                    <Link href={`/admin/projects/${p.project_id}`} className="font-mono text-xs text-blue hover:underline">
                      {projects.get(p.project_id)?.reference}
                    </Link>
                  </td>
                  <td className="px-4 py-3 tabular-nums">{formatMoney(p.amount_minor, p.currency)}</td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-2">
                      <PaymentBadge status={p.status} />
                      {p.provider === "dev_simulated" && <DevLabel>Simulated</DevLabel>}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-muted">{formatDate(p.created_at, true)}</td>
                  <td className="px-4 py-3 text-slate-muted">{formatDate(p.paid_at, true)}</td>
                  <td className="px-4 py-3">
                    {p.receipt_url ? (
                      <a href={p.receipt_url} target="_blank" rel="noopener noreferrer" className="text-blue hover:underline">
                        Receipt
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
