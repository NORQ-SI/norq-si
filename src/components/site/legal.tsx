import { getSettings } from "@/lib/settings";
import { Notice } from "@/components/ui/misc";

export async function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <article className="mx-auto max-w-3xl px-5 py-16 sm:px-8 sm:py-24">
      <h1 className="text-3xl font-semibold sm:text-4xl">{title}</h1>
      <p className="mt-3 text-sm text-slate-muted">Last updated {updated}</p>
      {!s.policiesApproved && (
        <Notice tone="amber" title="Draft: requires business and legal review" className="mt-6">
          This document describes how the platform currently handles data. It has not yet been reviewed by NORQ&apos;s owners or legal counsel and is not final.
        </Notice>
      )}
      <div className="mt-10 space-y-8 text-[15px] leading-relaxed text-slate-deep [&_h2]:mb-3 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-navy [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
        <section>
          <h2>Who we are</h2>
          <p>
            NORQ operates norq.si. {s.legalEntityName ? `The service is provided by ${s.legalEntityName}.` : "[Legal entity name to be confirmed by the owner.]"}{" "}
            {s.businessAddress ? `Registered address: ${s.businessAddress}.` : "[Registered address to be confirmed.]"} {s.contactEmail ? `Contact: ${s.contactEmail}.` : "[Contact email to be confirmed.]"}
          </p>
        </section>
        {children}
      </div>
    </article>
  );
}
