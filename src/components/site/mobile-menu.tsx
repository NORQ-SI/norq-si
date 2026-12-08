"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { Menu, X } from "lucide-react";
import { nav } from "@/lib/site";
import { buttonClass } from "@/components/ui/button";

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="-mr-2 inline-flex h-11 w-11 items-center justify-center rounded-md text-navy hover:bg-silver-soft"
      >
        {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
        <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
      </button>
      {open && (
        <div id={id} className="absolute inset-x-0 top-full border-y border-silver bg-white px-5 pt-2 pb-5 shadow-lift animate-fade-up">
          <nav aria-label="Mobile" className="flex flex-col" onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}>
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className="border-b border-silver-soft py-3.5 text-base text-navy">
                {n.label}
              </Link>
            ))}
            <Link href="/sign-in" className="border-b border-silver-soft py-3.5 text-base text-navy">
              Sign in
            </Link>
            <Link href="/#start" className={buttonClass({ variant: "navy", size: "lg", className: "mt-4 w-full" })}>
              Start a project
            </Link>
          </nav>
        </div>
      )}
    </div>
  );
}
