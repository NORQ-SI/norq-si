import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { site } from "@/lib/site";

const columns = [
  { title: "Platform", links: [["/how-it-works", "How it works"], ["/solutions", "Solutions"], ["/faq", "FAQ"], ["/#start", "Start a project"]] },
  { title: "Account", links: [["/sign-in", "Sign in"], ["/dashboard", "Your projects"]] },
  { title: "Company", links: [["/contact", "Contact"], ["/privacy", "Privacy policy"], ["/terms", "Terms of service"]] },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t border-silver bg-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="space-y-3">
          <Wordmark />
          <p className="max-w-xs text-sm leading-relaxed text-slate-muted">{site.tagline} Professionally managed execution for clearly defined outcomes.</p>
        </div>
        {columns.map((c) => (
          <nav key={c.title} aria-label={c.title} className="space-y-3">
            <p className="text-xs font-medium tracking-[0.14em] text-slate-muted uppercase">{c.title}</p>
            <ul className="space-y-2">
              {c.links.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="text-sm text-slate-deep hover:text-blue">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-silver-soft">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-6 text-xs text-slate-muted sm:flex-row sm:justify-between sm:px-8">
          <p>© {new Date().getFullYear()} NORQ. All rights reserved.</p>
          <p>{site.domain}</p>
        </div>
      </div>
    </footer>
  );
}
