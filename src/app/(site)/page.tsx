import { HeroComposer } from "@/components/site/hero-composer";
import { Comparison, FaqList, FinalCta, HowItWorks, OutcomesBand, Solutions, TrustLine, WhyNorq } from "@/components/site/sections";
import { env, features } from "@/lib/env";

export default function Home() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "NORQ",
    url: env.appUrl,
    description: "Intelligence. Executed on demand.",
  };
  return (
    <>
      <section id="start" aria-labelledby="hero-title" className="atmosphere -mt-18 scroll-mt-4 pt-18">
        <div className="mx-auto max-w-5xl px-5 pt-10 pb-16 sm:px-8 sm:pt-16 sm:pb-24">
          <div className="text-center">
            <p className="text-xs font-medium tracking-[0.18em] text-blue uppercase sm:text-[13px]">The intelligence execution platform</p>
            <h1 id="hero-title" className="mt-4 text-[40px] leading-[1.06] font-semibold sm:text-[52px] lg:text-[54px] xl:whitespace-nowrap">
              Intelligence. <span className="text-blue">Executed on demand.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-[17px] leading-relaxed text-slate-muted sm:text-lg">
              From simple requests to complex projects. Tell us what you need, and we&apos;ll take it from here.
            </p>
          </div>
          <div className="mx-auto mt-9 max-w-3xl sm:mt-11">
            <HeroComposer maxChars={env.ai.maxPromptChars} attachmentsEnabled={features.customerUploads} />
          </div>
          <p id="privacy-note" className="mx-auto mt-6 max-w-xl text-center text-xs leading-relaxed text-slate-muted">
            Your preview is free and needs no account. Please don&apos;t include passwords, API keys, financial account details or other highly sensitive information.
          </p>
          <div className="mt-8">
            <TrustLine />
          </div>
        </div>
      </section>
      <OutcomesBand />
      <HowItWorks />
      <Solutions />
      <Comparison />
      <WhyNorq />
      <FaqList limit={5} />
      <FinalCta />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
