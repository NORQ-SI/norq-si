"use client";

import { useMemo, useState, useTransition } from "react";
import { Loader2, Plus, Send, Trash2 } from "lucide-react";
import type { ActionResult } from "@/app/actions/admin";
import type { QuoteInput } from "@/lib/quotes";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { formatMoney, toMinor, cn } from "@/lib/utils";

interface Item {
  description: string;
  quantity: number;
  unitAmount: string;
}

export function QuoteEditor({
  defaults,
  currencies,
  taxEnabled,
  hasDraft,
  canEdit,
  save,
  send,
}: {
  defaults: QuoteInput;
  currencies: string[];
  taxEnabled: boolean;
  hasDraft: boolean;
  canEdit: boolean;
  save: (input: QuoteInput) => Promise<ActionResult>;
  send: () => Promise<ActionResult>;
}) {
  const [v, setV] = useState<QuoteInput>(defaults);
  const [items, setItems] = useState<Item[]>((defaults.items as Item[] | undefined)?.length ? (defaults.items as Item[]) : [{ description: "", quantity: 1, unitAmount: "" }]);
  const [result, setResult] = useState<ActionResult>(null);
  const [pending, start] = useTransition();
  const [sending, startSend] = useTransition();
  const set = <K extends keyof QuoteInput>(k: K, val: QuoteInput[K]) => setV((p) => ({ ...p, [k]: val }));

  const totals = useMemo(() => {
    const cur = v.currency || "eur";
    let subtotal = 0;
    if (v.pricingMode === "fixed") subtotal = toMinor(v.fixedAmount ?? "", cur) ?? 0;
    else subtotal = items.reduce((s, i) => s + (toMinor(i.unitAmount, cur) ?? 0) * (Number(i.quantity) || 0), 0);
    const rate = Number(v.taxRatePercent ?? 0) || 0;
    const tax = Math.round((subtotal * Math.round(rate * 100)) / 10000);
    return { subtotal, tax, total: subtotal + tax, cur };
  }, [v, items]);

  const onSave = () =>
    start(async () => {
      setResult(await save({ ...v, items: v.pricingMode === "itemized" ? items : [] }));
    });
  const onSend = () =>
    startSend(async () => {
      if (!confirm("Send this proposal to the customer by email?")) return;
      setResult(await send());
    });

  if (!canEdit) return <p className="text-sm text-slate-muted">Only administrators and project managers can edit quotes.</p>;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="q-title" label="Proposal title" className="sm:col-span-2">
          <Input id="q-title" value={v.title} onChange={(e) => set("title", e.target.value)} />
        </Field>
        <Field id="q-scope" label="Scope of work" className="sm:col-span-2">
          <Textarea id="q-scope" rows={5} value={v.scope} onChange={(e) => set("scope", e.target.value)} />
        </Field>
        <Field id="q-deliverables" label="Deliverables" hint="One per line.">
          <Textarea id="q-deliverables" rows={5} value={v.deliverables as string} onChange={(e) => set("deliverables", e.target.value)} />
        </Field>
        <Field id="q-exclusions" label="Exclusions" hint="One per line." optional>
          <Textarea id="q-exclusions" rows={5} value={v.exclusions as string} onChange={(e) => set("exclusions", e.target.value)} />
        </Field>
      </div>

      <fieldset className="space-y-4 rounded-xl border border-silver p-4">
        <legend className="px-1 text-sm font-medium text-navy">Pricing</legend>
        <div className="flex flex-wrap gap-4">
          <div className="inline-flex rounded-md border border-silver p-0.5" role="radiogroup" aria-label="Pricing mode">
            {(["fixed", "itemized"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={v.pricingMode === m}
                onClick={() => set("pricingMode", m)}
                className={cn("h-9 rounded px-3 text-sm capitalize", v.pricingMode === m ? "bg-navy text-white" : "text-slate-deep hover:bg-silver-soft")}
              >
                {m === "fixed" ? "Fixed price" : "Itemized"}
              </button>
            ))}
          </div>
          <div className="w-32">
            <label htmlFor="q-currency" className="sr-only">
              Currency
            </label>
            <Select id="q-currency" value={v.currency} onChange={(e) => set("currency", e.target.value)}>
              {currencies.map((c) => (
                <option key={c} value={c}>
                  {c.toUpperCase()}
                </option>
              ))}
            </Select>
          </div>
        </div>
        {v.pricingMode === "fixed" ? (
          <Field id="q-fixed" label="Fixed price" hint="Enter the amount in major units, e.g. 2500 or 2500.00">
            <Input id="q-fixed" inputMode="decimal" value={v.fixedAmount ?? ""} onChange={(e) => set("fixedAmount", e.target.value)} className="max-w-xs" />
          </Field>
        ) : (
          <div className="space-y-2">
            {items.map((it, i) => (
              <div key={i} className="grid grid-cols-[1fr_70px_120px_40px] gap-2">
                <Input aria-label={`Item ${i + 1} description`} placeholder="Description" value={it.description} onChange={(e) => setItems((a) => a.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} />
                <Input aria-label={`Item ${i + 1} quantity`} inputMode="numeric" value={it.quantity} onChange={(e) => setItems((a) => a.map((x, j) => (j === i ? { ...x, quantity: Number(e.target.value.replace(/\D/g, "")) || 0 } : x)))} />
                <Input aria-label={`Item ${i + 1} unit price`} inputMode="decimal" placeholder="Unit price" value={it.unitAmount} onChange={(e) => setItems((a) => a.map((x, j) => (j === i ? { ...x, unitAmount: e.target.value } : x)))} />
                <button type="button" aria-label={`Remove item ${i + 1}`} onClick={() => setItems((a) => a.filter((_, j) => j !== i))} className="inline-flex h-11 items-center justify-center rounded-md text-slate-muted hover:bg-silver-soft">
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            ))}
            <Button variant="ghost" size="sm" onClick={() => setItems((a) => [...a, { description: "", quantity: 1, unitAmount: "" }])}>
              <Plus className="size-4" aria-hidden /> Add line item
            </Button>
          </div>
        )}
        {taxEnabled && (
          <div className="grid max-w-md grid-cols-2 gap-3">
            <Field id="q-taxlabel" label="Tax label">
              <Input id="q-taxlabel" value={v.taxLabel ?? ""} onChange={(e) => set("taxLabel", e.target.value)} placeholder="VAT" />
            </Field>
            <Field id="q-taxrate" label="Tax rate (%)">
              <Input id="q-taxrate" inputMode="decimal" value={String(v.taxRatePercent ?? 0)} onChange={(e) => set("taxRatePercent", e.target.value as unknown as number)} />
            </Field>
          </div>
        )}
        <dl className="flex flex-wrap gap-x-6 gap-y-1 border-t border-silver pt-3 text-sm">
          <div className="flex gap-2">
            <dt className="text-slate-muted">Subtotal</dt>
            <dd className="tabular-nums">{formatMoney(totals.subtotal, totals.cur)}</dd>
          </div>
          {taxEnabled && (
            <div className="flex gap-2">
              <dt className="text-slate-muted">Tax</dt>
              <dd className="tabular-nums">{formatMoney(totals.tax, totals.cur)}</dd>
            </div>
          )}
          <div className="flex gap-2 font-medium text-navy">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatMoney(totals.total, totals.cur)}</dd>
          </div>
        </dl>
        <p className="text-xs text-slate-muted">Totals are recalculated on the server when saved.</p>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="q-timeline" label="Estimated timeline">
          <Input id="q-timeline" value={v.timeline} onChange={(e) => set("timeline", e.target.value)} placeholder="e.g. 3–4 weeks from payment" />
        </Field>
        <Field id="q-expires" label="Quote valid until">
          <Input id="q-expires" type="date" value={v.expiresOn} onChange={(e) => set("expiresOn", e.target.value)} />
        </Field>
        <Field id="q-revisions" label="Revision terms" optional>
          <Textarea id="q-revisions" rows={3} value={v.revisionTerms ?? ""} onChange={(e) => set("revisionTerms", e.target.value)} />
        </Field>
        <Field id="q-payment" label="Payment terms" optional>
          <Textarea id="q-payment" rows={3} value={v.paymentTerms ?? ""} onChange={(e) => set("paymentTerms", e.target.value)} />
        </Field>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={onSave} disabled={pending || sending} variant="secondary">
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Save draft
        </Button>
        <Button onClick={onSend} disabled={!hasDraft || pending || sending} title={hasDraft ? undefined : "Save a draft first"}>
          {sending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />}
          Send to customer
        </Button>
        {result?.message && (
          <p role={result.ok ? "status" : "alert"} className={cn("text-sm", result.ok ? "text-teal" : "text-red-ink")}>
            {result.message}
          </p>
        )}
      </div>
    </div>
  );
}
