"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { signInAction, type SignInState } from "@/app/actions/auth";
import { Field, Input } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { DevLabel } from "@/components/ui/misc";

export function SignInForm({ next, devOutbox }: { next: string; devOutbox: boolean }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signInAction, null);
  if (state?.sent) {
    return (
      <div className="text-center" role="status">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-teal-50">
          <MailCheck className="size-6 text-teal" aria-hidden />
        </span>
        <h2 className="mt-5 text-xl font-semibold text-navy">Check your email</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-slate-muted">
          If <span className="font-medium text-navy">{state.email}</span> can sign in, a secure link is on its way. It can be used once.
        </p>
        {devOutbox && (
          <p className="mt-5 flex flex-col items-center gap-2 text-sm">
            <DevLabel>Development email outbox</DevLabel>
            <Link href="/dev/outbox" className="font-medium text-blue hover:underline">
              Open the development outbox
            </Link>
          </p>
        )}
      </div>
    );
  }
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next} />
      <Field id="email" label="Email address" error={state?.error}>
        <Input id="email" name="email" type="email" inputMode="email" autoComplete="email" required autoFocus aria-invalid={Boolean(state?.error)} aria-describedby={state?.error ? "email-error" : undefined} />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {pending ? "Sending link…" : "Email me a sign-in link"}
      </Button>
      <p className="text-center text-xs leading-relaxed text-slate-muted">No password needed. We&apos;ll email you a one-time link.</p>
    </form>
  );
}
