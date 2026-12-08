import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main" className="flex flex-1 flex-col items-center justify-center px-5 py-24 text-center">
      <Wordmark />
      <h1 className="mt-10 text-3xl font-semibold text-navy">Page not found</h1>
      <p className="mt-3 max-w-md text-slate-muted">The page you&apos;re looking for doesn&apos;t exist, or you don&apos;t have access to it.</p>
      <Link href="/" className={buttonClass({ variant: "navy", size: "lg", className: "mt-8" })}>
        Back to NORQ
      </Link>
    </main>
  );
}
