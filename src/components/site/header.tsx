import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { buttonClass } from "@/components/ui/button";
import { nav } from "@/lib/site";
import { MobileMenu } from "./mobile-menu";

export function SiteHeader() {
  return (
    <header className="relative z-20">
      <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="rounded-md py-2" aria-label="NORQ home">
          <Wordmark />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="rounded-md px-3 py-2 text-[15px] text-slate-deep transition-colors hover:text-navy hover:bg-silver-soft">
              {n.label}
            </Link>
          ))}
          <span className="mx-2 h-5 w-px bg-silver" aria-hidden />
          <Link href="/sign-in" className="rounded-md px-3 py-2 text-[15px] text-slate-deep transition-colors hover:text-navy hover:bg-silver-soft">
            Sign in
          </Link>
          <Link href="/#start" className={buttonClass({ variant: "navy", size: "sm", className: "ml-1 h-10 px-4" })}>
            Start a project
          </Link>
        </nav>
        <MobileMenu />
      </div>
    </header>
  );
}
