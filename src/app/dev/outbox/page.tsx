import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { EmptyState, Notice } from "@/components/ui/misc";

export const metadata = { title: "Development outbox" };

export default async function Outbox() {
  const mails = await db().findMany("notifications", { status: "dev_outbox" }, { orderBy: "created_at", limit: 30 });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Development email outbox</h1>
      <Notice tone="amber">These emails were NOT delivered. They are captured here because no email provider (Resend) is configured.</Notice>
      {mails.length === 0 && <EmptyState title="No emails yet" />}
      {mails.map((m) => (
        <details key={m.id} className="rounded-xl border border-silver bg-white" data-testid="outbox-item">
          <summary className="cursor-pointer px-5 py-4">
            <span className="font-medium text-navy">{m.subject}</span>
            <span className="block text-sm text-slate-muted">
              To {m.recipient} · {m.template} · {formatDate(m.created_at, true)}
            </span>
          </summary>
          <iframe title={m.subject} sandbox="allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation" srcDoc={m.body_html ?? ""} className="h-[620px] w-full border-t border-silver" />
        </details>
      ))}
    </div>
  );
}
