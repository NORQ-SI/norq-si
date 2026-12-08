import type { Metadata } from "next";
import Link from "next/link";
import { verifyAction } from "@/app/actions/auth";
import { BrandMark } from "@/components/brand/logo";
import { Button, buttonClass } from "@/components/ui/button";
import { Notice } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Confirm sign-in", robots: { index: false, follow: false }, referrer: "no-referrer" };

const ERRORS: Record<string, string> = {
  invalid: "This sign-in link is not valid.",
  expired: "This sign-in link has expired.",
  used: "This sign-in link has already been used.",
};

/**
 * Two-step verification: the emailed link opens this page and the user
 * confirms with a POST, so link scanners that prefetch URLs cannot consume it.
 */
export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token, error } = await searchParams;
  return (
    <div className="mx-auto w-full max-w-md px-5 py-16 sm:py-24">
      <div className="rounded-2xl border border-silver bg-white p-6 text-center shadow-card sm:p-8">
        <BrandMark size={44} className="mx-auto" />
        {error || !token ? (
          <>
            <h1 className="mt-5 text-2xl font-semibold text-navy">Link unavailable</h1>
            <Notice tone="amber" className="mt-5 text-left">
              {ERRORS[error ?? "invalid"] ?? ERRORS.invalid} Request a new link to continue.
            </Notice>
            <Link href="/sign-in" className={buttonClass({ size: "lg", className: "mt-6 w-full" })}>
              Request a new link
            </Link>
          </>
        ) : (
          <>
            <h1 className="mt-5 text-2xl font-semibold text-navy">Continue to NORQ</h1>
            <p className="mt-2 text-[15px] text-slate-muted">Confirm to sign in securely on this device.</p>
            <form action={verifyAction} className="mt-6">
              <input type="hidden" name="token" value={token} />
              <Button type="submit" size="lg" className="w-full">
                Sign in
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
