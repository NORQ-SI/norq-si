import Link from "next/link";
import { Plus } from "lucide-react";
import { Wordmark } from "@/components/brand/logo";

export function FlowHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-silver/70 bg-cloud/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="rounded-md py-2" aria-label="NORQ home">
          <Wordmark className="text-[17px]" />
        </Link>
        <nav aria-label="Workspace" className="flex items-center gap-1">
          <Link href="/#start" className="inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm text-slate-deep hover:bg-silver-soft">
            <Plus className="size-4" aria-hidden /> <span>New request</span>
          </Link>
          <Link href="/sign-in" className="inline-flex h-10 items-center rounded-md px-3 text-sm text-slate-deep hover:bg-silver-soft">
            Sign in
          </Link>
        </nav>
      </div>
    </header>
  );
}
