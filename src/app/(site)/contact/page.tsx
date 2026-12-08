import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { Eyebrow } from "@/components/ui/misc";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "Contact", alternates: { canonical: "/contact" } };
export const dynamic = "force-dynamic";

export default async function Page() {
  const s = await getSettings();
  return (
    <section className="mx-auto max-w-3xl px-5 py-20 sm:px-8 sm:py-28">
      <Eyebrow>Contact</Eyebrow>
      <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">Talk to NORQ</h1>
      <p className="mt-4 text-lg leading-relaxed text-slate-muted">The fastest way to reach our team about a project is to describe it. You&apos;ll get a preliminary assessment immediately and our team will review your request.</p>
      <Link href="/#start" className={buttonClass({ size: "lg", className: "mt-8" })}>
        Start a project
      </Link>
      <dl className="mt-12 grid gap-6 border-t border-silver pt-8 sm:grid-cols-2">
        <div>
          <dt className="text-sm text-slate-muted">Email</dt>
          <dd className="mt-1 text-navy">{s.contactEmail ? <a href={`mailto:${s.contactEmail}`} className="text-blue hover:underline">{s.contactEmail}</a> : "Available soon"}</dd>
        </div>
        {s.businessAddress && (
          <div>
            <dt className="text-sm text-slate-muted">Address</dt>
            <dd className="mt-1 whitespace-pre-line text-navy">{s.businessAddress}</dd>
          </div>
        )}
        {s.legalEntityName && (
          <div>
            <dt className="text-sm text-slate-muted">Company</dt>
            <dd className="mt-1 text-navy">{s.legalEntityName}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}
