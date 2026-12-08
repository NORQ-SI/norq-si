import type { Metadata } from "next";
import { FaqList, FinalCta } from "@/components/site/sections";
import { faq } from "@/lib/site";

export const metadata: Metadata = { title: "FAQ", description: "How the free preview, custom pricing, payment, timelines, revisions, confidentiality and delivery work at NORQ.", alternates: { canonical: "/faq" } };

export default function Page() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.filter((f) => !f.needsOwnerApproval).map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <>
      <FaqList headingLevel={1} />
      <FinalCta />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
