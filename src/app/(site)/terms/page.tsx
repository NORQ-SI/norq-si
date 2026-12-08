import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal";

export const metadata: Metadata = { title: "Terms of service", alternates: { canonical: "/terms" } };
export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <LegalPage title="Terms of service" updated="8 December 2026">
      <section>
        <h2>The service</h2>
        <p>NORQ provides professionally managed project execution. You can describe a request, receive a complimentary AI-generated preliminary assessment, submit the request for review, and receive a custom proposal.</p>
      </section>
      <section>
        <h2>Preliminary assessments</h2>
        <p>Assessments are generated automatically for discussion only. They are not quotes, offers, professional advice or commitments, and may contain errors. Nothing in an assessment binds NORQ to price, scope or timeline.</p>
      </section>
      <section>
        <h2>Proposals and acceptance</h2>
        <p>A contract for a project is formed only when you accept a specific, current version of a written proposal sent by NORQ and complete payment as stated in it. Proposals expire on the date shown. If a proposal is revised, only the latest version can be accepted.</p>
      </section>
      <section>
        <h2>Payment</h2>
        <p>Payment is taken upfront through Stripe-hosted checkout in the currency stated in the proposal. [Tax treatment, invoicing, refunds and cancellation terms must be confirmed by the owner before launch.]</p>
      </section>
      <section>
        <h2>Delivery, revisions and intellectual property</h2>
        <p>Deliverables, timelines and revision terms are those stated in the accepted proposal. [Ownership and licensing of deliverables, warranties and limitation of liability must be defined by the owner with legal counsel.]</p>
      </section>
      <section>
        <h2>Acceptable use</h2>
        <p>You must not use NORQ to request unlawful, harmful or deceptive work, or submit content you do not have the right to share. NORQ may decline any request.</p>
      </section>
      <section>
        <h2>Governing law</h2>
        <p>[To be confirmed by the owner.]</p>
      </section>
    </LegalPage>
  );
}
