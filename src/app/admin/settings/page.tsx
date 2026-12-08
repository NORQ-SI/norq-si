import { can, requireStaff } from "@/lib/dal";
import { getSettings } from "@/lib/settings";
import { env, features, isProduction } from "@/lib/env";
import { paymentsMode } from "@/lib/payments";
import { saveSettingsAction } from "@/app/actions/admin";
import { ActionForm } from "@/components/admin/action-form";
import { Badge, Card, Notice, PageHeader } from "@/components/ui/misc";
import { Field, Input, Textarea } from "@/components/ui/field";

export const metadata = { title: "Settings" };

function Status({ on, label, off = "Not configured" }: { on: boolean; label?: string; off?: string }) {
  return <Badge tone={on ? "teal" : "amber"}>{on ? (label ?? "Configured") : off}</Badge>;
}

export default async function SettingsPage() {
  const user = await requireStaff();
  const s = await getSettings();
  const editable = can.editSettings(user);
  const integrations: [string, React.ReactNode][] = [
    ["Database", features.supabase ? <Status on label="Supabase" /> : <Status on={false} off={isProduction ? "Missing" : "Local dev store"} />],
    ["AI assessments", features.ai ? <Status on label={`Model: ${env.ai.model}`} /> : <Status on={false} off={features.aiDevSample ? "Dev sample only" : "Disabled"} />],
    ["Payments", paymentsMode() === "stripe" ? <Status on label={env.stripe.secretKey?.startsWith("sk_live") ? "Stripe live" : "Stripe test mode"} /> : <Status on={false} off={paymentsMode() === "dev_simulated" ? "Simulated (dev)" : "Disabled"} />],
    ["Email", features.email ? <Status on label="Resend" /> : <Status on={false} off={isProduction ? "Disabled" : "Dev outbox"} />],
    ["Team notifications", <Status key="t" on={env.email.teamRecipients.length > 0} label={`${env.email.teamRecipients.length} recipient(s)`} />],
    ["Rate limiting", <Status key="r" on={Boolean(env.rateLimit.upstashUrl)} label="Upstash Redis" off="In-memory (single instance)" />],
    ["Customer uploads", <Status key="u" on={features.customerUploads} label="Enabled" off="Disabled until scanning is configured" />],
    ["Analytics", <Status key="a" on={Boolean(process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN)} label="Plausible" off="Off" />],
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Business details and quoting defaults. Integrations are configured through environment variables." />
      <Card className="p-5">
        <h2 className="mb-4 font-semibold text-navy">Integrations</h2>
        <dl className="grid gap-3 sm:grid-cols-2">
          {integrations.map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-3 rounded-lg border border-silver px-3 py-2.5 text-sm">
              <dt className="text-slate-deep">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </Card>
      {!editable && <Notice tone="amber">Only administrators can change settings.</Notice>}
      <Card className="p-5">
        <ActionForm action={saveSettingsAction} submitLabel="Save settings">
          <fieldset disabled={!editable} className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="legalEntityName" label="Legal entity name" optional hint="Shown in the footer and legal pages once set.">
                <Input id="legalEntityName" name="legalEntityName" defaultValue={s.legalEntityName ?? ""} />
              </Field>
              <Field id="contactEmail" label="Public contact email" optional>
                <Input id="contactEmail" name="contactEmail" type="email" defaultValue={s.contactEmail ?? ""} />
              </Field>
              <Field id="businessAddress" label="Business address" optional className="sm:col-span-2">
                <Textarea id="businessAddress" name="businessAddress" rows={2} defaultValue={s.businessAddress ?? ""} />
              </Field>
              <Field id="responseTimeCommitment" label="Response-time statement" optional hint="Leave empty to make no promise. Example: “We usually reply within two business days.”" className="sm:col-span-2">
                <Input id="responseTimeCommitment" name="responseTimeCommitment" defaultValue={s.responseTimeCommitment ?? ""} />
              </Field>
              <Field id="budgetRanges" label="Budget ranges offered to customers" optional hint="One per line. Leave empty to hide the budget question.">
                <Textarea id="budgetRanges" name="budgetRanges" rows={4} defaultValue={s.budgetRanges.join("\n")} />
              </Field>
              <div className="space-y-4">
                <Field id="currencies" label="Enabled currencies" hint="ISO codes, comma separated, e.g. eur, usd">
                  <Input id="currencies" name="currencies" defaultValue={s.currencies.join(", ")} />
                </Field>
                <Field id="defaultCurrency" label="Default currency">
                  <Input id="defaultCurrency" name="defaultCurrency" defaultValue={s.defaultCurrency} />
                </Field>
                <Field id="quoteValidityDays" label="Default quote validity (days)">
                  <Input id="quoteValidityDays" name="quoteValidityDays" type="number" min={1} max={365} defaultValue={s.quoteValidityDays} />
                </Field>
              </div>
            </div>
            <fieldset className="space-y-3 rounded-xl border border-silver p-4">
              <legend className="px-1 text-sm font-medium text-navy">Tax</legend>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="taxEnabled" defaultChecked={s.taxEnabled} className="size-4 accent-blue" /> Allow tax lines on quotes
              </label>
              <p className="text-xs text-slate-muted">Tax treatment must be confirmed with an accountant before enabling. NORQ does not calculate tax automatically.</p>
              <div className="grid max-w-md grid-cols-2 gap-3">
                <Field id="defaultTaxLabel" label="Default label" optional>
                  <Input id="defaultTaxLabel" name="defaultTaxLabel" defaultValue={s.defaultTaxLabel ?? ""} />
                </Field>
                <Field id="defaultTaxRate" label="Default rate (%)">
                  <Input id="defaultTaxRate" name="defaultTaxRate" inputMode="decimal" defaultValue={s.defaultTaxRateBps / 100} />
                </Field>
              </div>
            </fieldset>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="defaultRevisionTerms" label="Default revision terms" optional>
                <Textarea id="defaultRevisionTerms" name="defaultRevisionTerms" rows={3} defaultValue={s.defaultRevisionTerms ?? ""} />
              </Field>
              <Field id="defaultPaymentTerms" label="Default payment terms" optional>
                <Textarea id="defaultPaymentTerms" name="defaultPaymentTerms" rows={3} defaultValue={s.defaultPaymentTerms ?? ""} />
              </Field>
            </div>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="policiesApproved" defaultChecked={s.policiesApproved} className="mt-0.5 size-4 accent-blue" />
              <span>Privacy policy and terms have been reviewed by the business owner and legal counsel. This removes the “draft” banner from those pages.</span>
            </label>
          </fieldset>
        </ActionForm>
      </Card>
    </div>
  );
}
