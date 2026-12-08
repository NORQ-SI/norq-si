import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { features } from "@/lib/env";
import { DevLabel } from "@/components/ui/misc";
import { Wordmark } from "@/components/brand/logo";

export const metadata: Metadata = { robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Development-only tools. 404 in production. */
export default function DevLayout({ children }: { children: React.ReactNode }) {
  if (!features.devAdapters) notFound();
  return (
    <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-5 py-8">
      <div className="mb-8 flex items-center gap-3">
        <Wordmark />
        <DevLabel>Development tools · not available in production</DevLabel>
      </div>
      {children}
    </main>
  );
}
