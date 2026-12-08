"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { consumeMagicLink, requestMagicLink } from "@/lib/auth/magic-link";
import { destroySession } from "@/lib/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { env } from "@/lib/env";
import { log } from "@/lib/log";

export type SignInState = { sent?: boolean; error?: string; email?: string } | null;

export async function signInAction(_prev: SignInState, form: FormData): Promise<SignInState> {
  const email = z.email().max(254).safeParse(String(form.get("email") ?? "").trim().toLowerCase());
  if (!email.success) return { error: "Please enter a valid email address." };
  if (!(await rateLimit("signin", env.rateLimit.signInPerHour)).ok) return { error: "Too many attempts. Please try again later." };
  try {
    await requestMagicLink(email.data, String(form.get("next") ?? ""));
  } catch (e) {
    log.error("magic link request failed", e);
    return { error: "We could not send a sign-in link just now. Please try again." };
  }
  // Same response whether or not the address has an account (no enumeration).
  return { sent: true, email: email.data };
}

export async function verifyAction(form: FormData) {
  const token = String(form.get("token") ?? "");
  const res = await consumeMagicLink(token);
  if (!res.ok) redirect(`/auth/verify?error=${res.reason}`);
  redirect(res.redirectTo);
}

export async function signOutAction() {
  await destroySession();
  redirect("/");
}
