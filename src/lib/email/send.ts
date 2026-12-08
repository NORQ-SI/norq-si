import "server-only";
import { Resend } from "resend";
import { db } from "@/lib/db";
import { env, features, isProduction } from "@/lib/env";
import { log } from "@/lib/log";

export interface OutgoingEmail {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  template: string;
  projectId?: string | null;
}

let resend: Resend | null = null;

/**
 * Sends via Resend when configured. Otherwise, outside production, the email
 * is written to the DEVELOPMENT OUTBOX (/dev/outbox) and is NOT delivered.
 * In production without configuration nothing is sent and the attempt is
 * recorded as "skipped".
 */
export async function sendEmail(msg: OutgoingEmail) {
  const recipients = (Array.isArray(msg.to) ? msg.to : [msg.to]).filter(Boolean);
  for (const recipient of recipients) {
    let status: "sent" | "dev_outbox" | "failed" | "skipped" = "skipped";
    let providerId: string | null = null;
    let error: string | null = null;
    if (features.email) {
      try {
        resend ??= new Resend(env.email.resendKey);
        const res = await resend.emails.send({
          from: env.email.from!,
          to: recipient,
          subject: msg.subject,
          html: msg.html,
          text: msg.text,
          ...(env.email.replyTo ? { replyTo: env.email.replyTo } : {}),
        });
        if (res.error) throw new Error(res.error.message);
        status = "sent";
        providerId = res.data?.id ?? null;
      } catch (e) {
        status = "failed";
        error = e instanceof Error ? e.message.slice(0, 300) : "unknown";
        log.error(`email ${msg.template} failed`, e);
      }
    } else if (!isProduction) {
      status = "dev_outbox";
    } else {
      log.warn(`email ${msg.template} skipped: email provider not configured`);
    }
    try {
      await db().insert("notifications", {
        project_id: msg.projectId ?? null,
        recipient,
        template: msg.template,
        subject: msg.subject,
        status,
        provider_id: providerId,
        error,
        body_html: status === "dev_outbox" ? msg.html : null,
      });
    } catch (e) {
      log.error("notification record failed", e);
    }
  }
}

export function teamRecipients(): string[] {
  return env.email.teamRecipients;
}
