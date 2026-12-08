import "server-only";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { hashToken, newToken } from "@/lib/crypto";
import { sendEmail } from "@/lib/email/send";
import { magicLinkEmail } from "@/lib/email/templates";
import { createSession, ensureProfile } from "./session";

/** Only same-origin relative paths are allowed as post-login destinations. */
export function safeRedirect(path: string | null | undefined, fallback = "/dashboard") {
  if (!path || !path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return fallback;
  return path;
}

export async function requestMagicLink(email: string, redirectTo?: string | null) {
  const normalized = email.trim().toLowerCase();
  const token = newToken();
  await db().insert("auth_tokens", {
    token_hash: hashToken(token),
    purpose: "magic_link",
    email: normalized,
    redirect_to: safeRedirect(redirectTo),
    expires_at: new Date(Date.now() + env.auth.magicLinkMinutes * 60_000).toISOString(),
  });
  const url = `${env.appUrl}/auth/verify?token=${encodeURIComponent(token)}`;
  await sendEmail({ to: normalized, ...magicLinkEmail({ url, minutes: env.auth.magicLinkMinutes }), template: "magic_link" });
}

export type ConsumeResult = { ok: true; redirectTo: string } | { ok: false; reason: "invalid" | "expired" | "used" };

/** Single-use: the conditional update on used_at=null makes concurrent replays fail. */
export async function consumeMagicLink(token: string): Promise<ConsumeResult> {
  if (!token || token.length > 100) return { ok: false, reason: "invalid" };
  const row = await db().findOne("auth_tokens", { token_hash: hashToken(token), purpose: "magic_link" });
  if (!row) return { ok: false, reason: "invalid" };
  if (row.used_at) return { ok: false, reason: "used" };
  if (new Date(row.expires_at) < new Date()) return { ok: false, reason: "expired" };
  const claimed = await db().update("auth_tokens", { id: row.id, used_at: null }, { used_at: new Date().toISOString() });
  if (claimed.length !== 1) return { ok: false, reason: "used" };
  const profile = await ensureProfile(row.email);
  // Link any projects submitted with this (now verified) email address.
  await db().update("projects", { customer_email: row.email, customer_id: null }, { customer_id: profile.id });
  await createSession(profile.id);
  return { ok: true, redirectTo: safeRedirect(row.redirect_to) };
}
