import type { Metadata } from "next";
import { FinalCta, HowItWorks, OutcomesBand } from "@/components/site/sections";

export const metadata: Metadata = { title: "How it works", description: "Describe what you need, receive a free preliminary assessment, get a custom proposal, pay securely and receive the finished outcome.", alternates: { canonical: "/how-it-works" } };

export default function Page() {
  return (
    <>
      <HowItWorks headingLevel={1} />
      <OutcomesBand />
      <div className="h-20" />
      <FinalCta />
    </>
  );
}
