"use client";

import { Button } from "@/components/ui/button";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="flex flex-1 flex-col items-center justify-center px-5 py-24 text-center">
      <h1 className="text-3xl font-semibold text-navy">Something went wrong</h1>
      <p className="mt-3 max-w-md text-slate-muted">We couldn&apos;t complete that request. Please try again. If it keeps happening, contact us.</p>
      <Button className="mt-8" size="lg" onClick={reset}>
        Try again
      </Button>
    </main>
  );
}
