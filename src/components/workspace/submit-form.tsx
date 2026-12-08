"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Loader2, Lock } from "lucide-react";
import { submitProjectAction, type SubmitState } from "@/app/actions/submit";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Notice } from "@/components/ui/misc";

export function SubmitForm({ needsPrompt, budgetRanges, maxChars, defaults }: { needsPrompt: boolean; budgetRanges: string[]; maxChars: number; defaults?: { name?: string; email?: string } }) {
  const [state, action, pending] = useActionState<SubmitState, FormData>(submitProjectAction, null);
  const e = state?.errors ?? {};
  const v = state?.values ?? {};
  const err = (k: keyof typeof e) => (e[k] ? { "aria-invalid": true, "aria-describedby": `${k}-error` } : {});

  return (
    <form action={action} className="space-y-6" noValidate>
      {e.form && <Notice tone="red">{e.form}</Notice>}
      {needsPrompt && (
        <Field id="prompt" label="What would you like to accomplish?" error={e.prompt}>
          <Textarea id="prompt" name="prompt" required minLength={12} maxLength={maxChars} rows={5} defaultValue={v.prompt} {...err("prompt")} />
        </Field>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="fullName" label="Full name" error={e.fullName}>
          <Input id="fullName" name="fullName" autoComplete="name" required defaultValue={v.fullName ?? defaults?.name} {...err("fullName")} />
        </Field>
        <Field id="email" label="Email address" error={e.email} hint="We'll send your confirmation and proposal here.">
          <Input id="email" name="email" type="email" inputMode="email" autoComplete="email" required defaultValue={v.email ?? defaults?.email} {...err("email")} />
        </Field>
        <Field id="company" label="Company" optional error={e.company}>
          <Input id="company" name="company" autoComplete="organization" defaultValue={v.company} />
        </Field>
        <Field id="website" label="Website" optional error={e.website}>
          <Input id="website" name="website" inputMode="url" autoComplete="url" placeholder="example.com" defaultValue={v.website} {...err("website")} />
        </Field>
        <Field id="phone" label="Phone" optional error={e.phone}>
          <Input id="phone" name="phone" type="tel" autoComplete="tel" defaultValue={v.phone} {...err("phone")} />
        </Field>
        <Field id="deadline" label="Desired deadline" optional error={e.deadline} hint="A date or a description, e.g. “before our March launch”.">
          <Input id="deadline" name="deadline" defaultValue={v.deadline} />
        </Field>
        {budgetRanges.length > 0 && (
          <Field id="budgetRange" label="Budget range" optional error={e.budgetRange} className="sm:col-span-2">
            <Select id="budgetRange" name="budgetRange" defaultValue={v.budgetRange ?? ""}>
              <option value="">Prefer not to say</option>
              {budgetRanges.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </Select>
          </Field>
        )}
      </div>
      <Field id="requirements" label="Additional requirements" optional error={e.requirements} hint="Anything else our team should know: context, constraints, examples you like.">
        <Textarea id="requirements" name="requirements" rows={4} maxLength={5000} defaultValue={v.requirements} />
      </Field>

      <fieldset className="space-y-3 rounded-xl border border-silver bg-cloud/60 p-4">
        <legend className="sr-only">Consent</legend>
        <label className="flex gap-3 text-sm leading-relaxed text-slate-deep">
          <input type="checkbox" name="privacyConsent" required className="mt-0.5 size-[18px] shrink-0 accent-blue" aria-describedby={e.privacyConsent ? "privacyConsent-error" : undefined} />
          <span>
            I agree that NORQ may store and process the information I&apos;ve provided to review my request and prepare a proposal, as described in the{" "}
            <Link href="/privacy" className="font-medium text-blue underline-offset-2 hover:underline" target="_blank">
              privacy policy
            </Link>
            .
          </span>
        </label>
        {e.privacyConsent && (
          <p id="privacyConsent-error" role="alert" className="pl-[30px] text-xs font-medium text-red-ink">
            {e.privacyConsent}
          </p>
        )}
        <label className="flex gap-3 text-sm leading-relaxed text-slate-deep">
          <input type="checkbox" name="marketingConsent" className="mt-0.5 size-[18px] shrink-0 accent-blue" />
          <span>Send me occasional updates about NORQ. Optional, and you can unsubscribe at any time.</span>
        </label>
      </fieldset>

      <div className="space-y-3">
        <button type="submit" disabled={pending} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-blue text-base font-medium text-white transition-colors hover:bg-blue-600 disabled:opacity-60">
          {pending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
          {pending ? "Submitting…" : "Submit for professional review"}
        </button>
        <p className="flex items-center justify-center gap-1.5 text-center text-sm text-slate-muted">
          <Lock className="size-3.5" aria-hidden /> No payment required. You&apos;ll receive a custom proposal first.
        </p>
      </div>
    </form>
  );
}
