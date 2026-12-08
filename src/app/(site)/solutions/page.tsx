import type { Metadata } from "next";
import { Comparison, FinalCta, Solutions } from "@/components/site/sections";

export const metadata: Metadata = { title: "Solutions", description: "AI and automation, websites and applications, business intelligence, creative, marketing, integrations, research and custom projects.", alternates: { canonical: "/solutions" } };

export default function Page() {
  return (
    <>
      <Solutions headingLevel={1} />
      <Comparison />
      <FinalCta />
    </>
  );
}
