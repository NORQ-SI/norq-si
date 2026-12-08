import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal";

export const metadata: Metadata = { title: "Privacy policy", alternates: { canonical: "/privacy" } };
export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <LegalPage title="Privacy policy" updated="8 December 2026">
      <section>
        <h2>What we collect and why</h2>
        <ul>
          <li>
            <strong>Preview requests.</strong> The text you enter to receive a preliminary assessment, and the generated assessment. Kept for a limited period (currently configured in hours, not indefinitely) and then deleted, unless you submit the project.
          </li>
          <li>
            <strong>Project submissions.</strong> Your name, email, and any optional details you provide (company, website, phone, deadline, budget range, requirements), together with your request and assessment. Used to review your request, prepare a proposal and deliver the project.
          </li>
          <li>
            <strong>Account and sign-in.</strong> Your email address and session records when you sign in with an emailed link. We do not use passwords.
          </li>
          <li>
            <strong>Payments.</strong> Payments are processed by Stripe on its hosted checkout. We receive confirmation of payment, amount and a receipt link. We do not receive or store full card details.
          </li>
          <li>
            <strong>Security records.</strong> Hashed network identifiers for rate limiting and an audit log of administrative actions.
          </li>
        </ul>
      </section>
      <section>
        <h2>Service providers</h2>
        <p>Depending on configuration, data is processed by the following providers on our behalf:</p>
        <ul>
          <li>An AI model provider, accessed through the Vercel AI Gateway, to generate preliminary assessments from the text you submit.</li>
          <li>Supabase, for database and private file storage.</li>
          <li>Stripe, for payment processing.</li>
          <li>Resend, for transactional emails.</li>
          <li>Vercel, for hosting.</li>
          <li>If enabled, a cookieless analytics provider that receives page views and anonymous event names only, never your request text or contact details.</li>
        </ul>
        <p>[The owner must confirm each provider&apos;s region, data processing terms and any international transfer safeguards before launch.]</p>
      </section>
      <section>
        <h2>What you should not send us</h2>
        <p>Please do not include passwords, API keys, financial account details or highly sensitive personal information in requests or messages. The platform attempts to remove obvious secrets automatically, but cannot guarantee it.</p>
      </section>
      <section>
        <h2>Cookies</h2>
        <p>We use strictly necessary cookies: one to keep your preview session, one for sign-in, and a short-lived one to show your submission reference. We do not use advertising cookies.</p>
      </section>
      <section>
        <h2>Marketing</h2>
        <p>We only send marketing emails if you opted in separately when submitting a project. You can withdraw consent at any time.</p>
      </section>
      <section>
        <h2>Retention and your rights</h2>
        <p>[Retention periods for submitted projects, invoices and audit logs, the legal bases for processing, and the procedure for access, correction, deletion and complaints must be set by the owner with legal counsel.]</p>
      </section>
    </LegalPage>
  );
}
