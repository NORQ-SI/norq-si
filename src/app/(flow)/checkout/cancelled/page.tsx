import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "Checkout cancelled", robots: { index: false, follow: false } };

export default async function CheckoutCancelled({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref } = await searchParams;
  const safeRef = ref && /^NQ-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(ref) ? ref : null;
  return (
    <div className="mx-auto w-full max-w-lg px-5 py-20 text-center">
      <h1 className="text-3xl font-semibold text-navy">Checkout cancelled</h1>
      <p className="mt-3 text-[17px] text-slate-muted">No payment was taken{safeRef ? ` for ${safeRef}` : ""}. Your accepted proposal is saved, and you can return to pay whenever you&apos;re ready.</p>
      <Link href="/dashboard" className={buttonClass({ variant: "navy", size: "lg", className: "mt-8" })}>
        Go to my projects
      </Link>
    </div>
  );
}
