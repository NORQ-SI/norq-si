"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { CreditCard, Loader2, ShieldCheck } from "lucide-react";
import { acceptProposalAction, checkoutAction, customerMessageAction, type CustomerResult } from "@/app/actions/customer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
import { track } from "@/lib/analytics/client";

type Ref = { token?: string; projectId?: string };

export function AcceptButton({ refObj, total }: { refObj: Ref; total: string }) {
  const [pending, start] = useTransition();
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      <label className="flex items-start gap-3 text-sm leading-relaxed text-slate-deep">
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 size-[18px] shrink-0 accent-blue" />
        <span>I have reviewed this proposal and accept its scope, deliverables, exclusions, timeline and price of {total}.</span>
      </label>
      <Button
        size="xl"
        className="w-full"
        disabled={!agreed || pending}
        onClick={() =>
          start(async () => {
            const r = await acceptProposalAction(refObj);
            if (!r?.ok) setError(r?.message ?? "Something went wrong.");
            else track("quote_accepted");
          })
        }
      >
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        Accept proposal
      </Button>
      {error && (
        <p role="alert" className="text-sm text-red-ink">
          {error}
        </p>
      )}
    </div>
  );
}

export function PayButton({ refObj, total, simulated }: { refObj: Ref; total: string; simulated: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      <Button
        size="xl"
        className="w-full"
        disabled={pending}
        onClick={() =>
          start(async () => {
            track("checkout_initiated");
            const r = await checkoutAction(refObj);
            if (r && !r.ok) setError(r.message ?? "Something went wrong.");
          })
        }
      >
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <CreditCard className="size-[18px]" aria-hidden />}
        Pay {total} securely
      </Button>
      <p className="flex items-center justify-center gap-1.5 text-center text-xs text-slate-muted">
        <ShieldCheck className="size-3.5" aria-hidden />
        {simulated ? "Development mode: checkout is simulated and no payment is taken." : "You'll complete payment on Stripe's secure hosted checkout."}
      </p>
      {error && (
        <p role="alert" className="text-sm text-red-ink">
          {error}
        </p>
      )}
    </div>
  );
}

export function MessageForm({ refObj, label = "Ask a question or request a change" }: { refObj: Ref; label?: string }) {
  const [state, action, pending] = useActionState<CustomerResult, FormData>(customerMessageAction.bind(null, refObj), null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);
  return (
    <form ref={formRef} action={action} className="space-y-3">
      <label htmlFor="cust-msg" className="text-sm font-medium text-slate-deep">
        {label}
      </label>
      <Textarea id="cust-msg" name="body" rows={3} maxLength={5000} required />
      <div className="flex items-center gap-3">
        <Button type="submit" variant="secondary" size="sm" disabled={pending}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Send message
        </Button>
        {state?.message && (
          <p role={state.ok ? "status" : "alert"} className={state.ok ? "text-sm text-teal" : "text-sm text-red-ink"}>
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
