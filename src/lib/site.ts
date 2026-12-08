/** Public, client-safe site content. Business facts that need owner approval live in settings, not here. */

export const site = {
  name: "NORQ",
  domain: "norq.si",
  tagline: "Intelligence. Executed on demand.",
  secondary: "Tell us what you need. We'll make it happen.",
  description:
    "NORQ is a professionally managed execution service. Describe what you need accomplished, receive a complimentary preliminary assessment, and get a custom proposal from our team.",
};

export const nav = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/solutions", label: "Solutions" },
  { href: "/faq", label: "FAQ" },
];

export const suggestions = [
  {
    icon: "globe",
    label: "Build a website",
    prompt:
      "I need a modern website for my business. It should explain our services clearly, work well on mobile, and let visitors book a consultation. We currently have no website.",
  },
  {
    icon: "workflow",
    label: "Automate my business",
    prompt:
      "We spend hours each week copying enquiries from email into a spreadsheet and sending follow-ups by hand. I'd like this automated so new leads are captured, organised and followed up consistently.",
  },
  {
    icon: "bot",
    label: "Develop an AI agent",
    prompt:
      "I want an AI assistant that answers common customer questions on our website using our own documentation, and hands complex conversations to a person on our team.",
  },
  {
    icon: "chart",
    label: "Research a market",
    prompt:
      "Research the market for premium home-office furniture in Central Europe: key competitors, pricing positions, customer segments and gaps we could realistically target.",
  },
  {
    icon: "compass",
    label: "Create a business strategy",
    prompt:
      "Help me shape a go-to-market strategy for a new B2B service: who to target first, how to position it, which channels to use and what to measure in the first six months.",
  },
  {
    icon: "plug",
    label: "Integrate my systems",
    prompt:
      "Our CRM, invoicing tool and project tracker don't talk to each other. I'd like customer and project data to stay in sync automatically without manual re-entry.",
  },
] as const;

export const categories = [
  { key: "ai_automation", title: "AI and automation", body: "Agents, assistants and workflows that remove repetitive work and respond faster." },
  { key: "websites_applications", title: "Websites and applications", body: "Websites, web apps and internal tools, designed and built to a professional standard." },
  { key: "business_intelligence", title: "Business intelligence", body: "Dashboards, reporting and data pipelines that turn scattered data into decisions." },
  { key: "creative_content", title: "Creative and content", body: "Brand assets, written content and media production with human editorial review." },
  { key: "marketing_growth", title: "Marketing and growth", body: "Campaigns, funnels and search visibility, planned and executed end to end." },
  { key: "systems_integrations", title: "Systems and integrations", body: "Connect the tools you already use so information moves without manual effort." },
  { key: "research_strategy", title: "Research and strategy", body: "Market research, competitive analysis and strategy, delivered as clear recommendations." },
  { key: "custom", title: "Custom projects", body: "If it can be clearly defined, describe it. We'll tell you how we would approach it." },
] as const;

export const steps = [
  { title: "Describe", body: "Tell us what you want to accomplish, in your own words. No technical knowledge required." },
  { title: "Assess", body: "NORQ Intelligence prepares a complimentary preliminary assessment. Refine it until it reflects what you need." },
  { title: "Define", body: "Submit your request. Our team reviews it and sends a custom proposal with scope, price and timeline." },
  { title: "Confirm", body: "Accept the proposal and pay securely through hosted checkout. Nothing is charged before you agree." },
  { title: "Execute", body: "We deliver the work, keep you updated and hand over your deliverables in your private workspace." },
] as const;

export const why = [
  { title: "Tailored execution", body: "Every project is scoped to your objective, not forced into a package." },
  { title: "Human oversight", body: "Every request is reviewed by our team before any proposal or work begins." },
  { title: "Transparent scopes", body: "Proposals state deliverables, exclusions, timeline and price before you commit." },
  { title: "Convenience", body: "One request, one point of contact, one secure workspace for updates and files." },
  { title: "Project-based pricing", body: "You pay for the outcome you agree to. No subscriptions, no seat licences." },
] as const;

/**
 * FAQ. Answers describe how the platform works today. Items marked
 * `needsOwnerApproval` describe business policy that has not been set yet;
 * they render with a neutral answer until the owner approves wording.
 */
export const faq: { q: string; a: string; needsOwnerApproval?: boolean }[] = [
  {
    q: "Is the preliminary assessment really free?",
    a: "Yes. Describing your request and receiving a preliminary assessment costs nothing and does not require an account or email address. The assessment is an AI-generated starting point, not a commitment.",
  },
  {
    q: "How is pricing decided?",
    a: "Every project is priced individually after professional review. Our team prepares a proposal with the scope, deliverables, price and estimated timeline. There are no fixed packages.",
  },
  {
    q: "What happens after I submit a project?",
    a: "You receive a confirmation with a project reference. Our team reviews your request, may ask clarifying questions, and then sends a proposal to your email through a secure link.",
  },
  {
    q: "When do I pay?",
    a: "Only after you have reviewed and accepted a proposal. Payment is taken upfront through Stripe-hosted checkout before execution begins. We never ask for card details by email.",
  },
  {
    q: "How long will my project take?",
    a: "Timelines depend on scope and are stated in each proposal. The preliminary assessment does not include delivery dates.",
  },
  {
    q: "Are revisions included?",
    a: "Revision terms are set out in each proposal, so you know what is included before you accept.",
    needsOwnerApproval: true,
  },
  {
    q: "Is my information kept confidential?",
    a: "Project details are accessible only to you and the NORQ team members working on your project. Please do not include passwords, API keys or financial account details in your request. See our privacy policy for how data is processed.",
    needsOwnerApproval: true,
  },
  {
    q: "How are deliverables provided?",
    a: "Completed deliverables are made available in your private project workspace, accessible after secure sign-in by email link.",
  },
];
