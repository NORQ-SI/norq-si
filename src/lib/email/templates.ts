/**
 * Branded, responsive, table-based email templates. Every dynamic value is
 * HTML-escaped. Emails link to authenticated pages instead of carrying
 * sensitive project content where possible.
 */

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

interface LayoutOpts {
  preheader: string;
  heading: string;
  paragraphs: string[];
  cta?: { label: string; url: string };
  footnote?: string;
  rows?: [string, string][];
}

function layout(o: LayoutOpts) {
  const rows = o.rows?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;border:1px solid #DCE5F0;border-radius:10px">${o.rows
        .map(
          ([k, v], i) =>
            `<tr><td style="padding:12px 16px;font-size:13px;color:#64748B;${i ? "border-top:1px solid #DCE5F0;" : ""}width:40%">${esc(k)}</td><td style="padding:12px 16px;font-size:14px;color:#0B1526;${i ? "border-top:1px solid #DCE5F0;" : ""}">${esc(v)}</td></tr>`,
        )
        .join("")}</table>`
    : "";
  const cta = o.cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 8px"><tr><td style="border-radius:10px;background:#315CE8"><a href="${esc(o.cta.url)}" style="display:inline-block;padding:13px 22px;font-size:15px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:10px">${esc(o.cta.label)}</a></td></tr></table>`
    : "";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(o.heading)}</title></head>
<body style="margin:0;padding:0;background:#F7F9FC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(o.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F7F9FC"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:0 4px 20px;font-size:18px;font-weight:600;letter-spacing:0.28em;color:#0B1526">NORQ<span style="color:#315CE8">.</span></td></tr>
<tr><td style="background:#FFFFFF;border:1px solid #DCE5F0;border-radius:16px;padding:32px 28px">
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;font-weight:600;color:#0B1526">${esc(o.heading)}</h1>
${o.paragraphs.map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#122238">${esc(p)}</p>`).join("")}
${rows}${cta}
${o.footnote ? `<p style="margin:20px 0 0;font-size:13px;line-height:1.5;color:#64748B">${esc(o.footnote)}</p>` : ""}
</td></tr>
<tr><td style="padding:20px 4px;font-size:12px;line-height:1.5;color:#64748B">NORQ · Intelligence. Executed on demand.<br>You are receiving this because of activity on norq.si.</td></tr>
</table></td></tr></table></body></html>`;
}

function text(o: LayoutOpts) {
  return [o.heading, "", ...o.paragraphs, "", ...(o.rows ?? []).map(([k, v]) => `${k}: ${v}`), o.cta ? `\n${o.cta.label}: ${o.cta.url}` : "", o.footnote ?? ""]
    .join("\n")
    .trim();
}

function build(subject: string, o: LayoutOpts) {
  return { subject, html: layout(o), text: text(o) };
}

export function magicLinkEmail(p: { url: string; minutes: number }) {
  return build("Your NORQ sign-in link", {
    preheader: "Sign in to your NORQ workspace.",
    heading: "Sign in to NORQ",
    paragraphs: ["Use the button below to sign in. The link can be used once."],
    cta: { label: "Sign in", url: p.url },
    footnote: `This link expires in ${p.minutes} minutes. If you did not request it, you can ignore this email.`,
  });
}

export function submissionConfirmationEmail(p: { name: string; reference: string; title: string; url: string; responseTime: string | null }) {
  return build(`Your project is in motion · ${p.reference}`, {
    preheader: "We have received your project request.",
    heading: "Your project is in motion.",
    paragraphs: [
      `Hi ${p.name},`,
      "Our team will review your request and prepare a customized proposal outlining the recommended scope, pricing and estimated timeline.",
      ...(p.responseTime ? [p.responseTime] : []),
    ],
    rows: [
      ["Project reference", p.reference],
      ["Project", p.title],
    ],
    cta: { label: "View your project", url: p.url },
    footnote: "No payment is required until you have reviewed and accepted a proposal.",
  });
}

export function teamNewProjectEmail(p: { reference: string; title: string; category: string | null; complexity: string | null; url: string }) {
  return build(`New project request · ${p.reference}`, {
    preheader: `New request: ${p.title}`,
    heading: "New project request",
    paragraphs: ["A new request is waiting for review. Customer details and the full assessment are in the dashboard."],
    rows: [
      ["Reference", p.reference],
      ["Title", p.title],
      ["Category", p.category ?? "—"],
      ["Preliminary complexity", p.complexity ?? "—"],
    ],
    cta: { label: "Open in dashboard", url: p.url },
  });
}

export function clarificationEmail(p: { name: string; reference: string; url: string }) {
  return build(`A question about your project · ${p.reference}`, {
    preheader: "Our team needs a little more information.",
    heading: "We have a question about your project",
    paragraphs: [`Hi ${p.name},`, "To prepare an accurate proposal, our team needs a little more information. Please reply from your project page."],
    cta: { label: "View the question", url: p.url },
  });
}

export function quoteEmail(p: { name: string; reference: string; title: string; total: string; expires: string; url: string; revision: boolean }) {
  return build(`${p.revision ? "Your revised proposal" : "Your proposal"} · ${p.reference}`, {
    preheader: `${p.revision ? "A revised" : "Your"} proposal for ${p.title} is ready.`,
    heading: p.revision ? "Your revised proposal is ready" : "Your proposal is ready",
    paragraphs: [`Hi ${p.name},`, "We have prepared a proposal with the recommended scope, deliverables, pricing and estimated timeline."],
    rows: [
      ["Project", p.title],
      ["Total", p.total],
      ["Valid until", p.expires],
    ],
    cta: { label: "Review proposal", url: p.url },
    footnote: "This secure link is personal to you. Please do not forward it.",
  });
}

export function paymentConfirmationEmail(p: { name: string; reference: string; amount: string; url: string }) {
  return build(`Payment confirmed · ${p.reference}`, {
    preheader: "Your payment was received.",
    heading: "Payment confirmed",
    paragraphs: [`Hi ${p.name},`, "Thank you. Your payment has been verified and your project is now scheduled for execution."],
    rows: [
      ["Reference", p.reference],
      ["Amount", p.amount],
    ],
    cta: { label: "View project", url: p.url },
  });
}

export function progressEmail(p: { name: string; reference: string; status: string; url: string }) {
  return build(`Project update · ${p.reference}`, {
    preheader: `Your project is now: ${p.status}`,
    heading: "Your project has an update",
    paragraphs: [`Hi ${p.name},`, `Your project status is now “${p.status}”. Details are on your project page.`],
    cta: { label: "View update", url: p.url },
  });
}

export function completionEmail(p: { name: string; reference: string; url: string }) {
  return build(`Your project is complete · ${p.reference}`, {
    preheader: "Your deliverables are ready.",
    heading: "Your project is complete",
    paragraphs: [`Hi ${p.name},`, "Your deliverables are ready in your secure project workspace."],
    cta: { label: "Access deliverables", url: p.url },
  });
}

export function teamPaymentEmail(p: { reference: string; amount: string; url: string }) {
  return build(`Payment verified · ${p.reference}`, {
    preheader: "A project has been paid.",
    heading: "Payment verified",
    paragraphs: ["A verified payment was received. The project is ready to start."],
    rows: [
      ["Reference", p.reference],
      ["Amount", p.amount],
    ],
    cta: { label: "Open project", url: p.url },
  });
}

export function teamCustomerMessageEmail(p: { reference: string; url: string }) {
  return build(`Customer message · ${p.reference}`, {
    preheader: "A customer sent a message.",
    heading: "New customer message",
    paragraphs: ["A customer sent a message on their project."],
    cta: { label: "Open project", url: p.url },
  });
}
