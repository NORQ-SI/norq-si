import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { env, isProduction } from "@/lib/env";
import { hashToken, newToken } from "@/lib/crypto";
import { audit } from "@/lib/audit";
import type { StaffRole } from "@/lib/db/types";

export const SESSION_COOKIE = isProduction ? "__Host-norq_session" : "norq_session";

export interface CurrentUser {
  id: string;
  email: string;
  name: string | null;
  role: StaffRole | "customer";
  isStaff: boolean;
}

export async function ensureProfile(email: string, name?: string | null) {
  const normalized = email.trim().toLowerCase();
  let profile = await db().findOne("profiles", { email: normalized });
  if (!profile) {
    try {
      profile = await db().insert("profiles", { email: normalized, full_name: name ?? null });
    } catch {
      profile = await db().findOne("profiles", { email: normalized });
    }
  }
  if (!profile) throw new Error("Could not create profile");
  // Bootstrap: the first admins come from configuration, never from user input.
  if (env.auth.bootstrapAdmins.includes(normalized)) {
    const m = await db().findOne("team_memberships", { profile_id: profile.id });
    if (!m) {
      await db().insert("team_memberships", { profile_id: profile.id, role: "admin", active: true });
      await audit({ id: profile.id, email: normalized }, "team.bootstrap_admin", "profile", profile.id);
    }
  }
  return profile;
}

export async function createSession(profileId: string) {
  const token = newToken();
  const expires = new Date(Date.now() + env.auth.sessionDays * 86400_000);
  await db().insert("sessions", { profile_id: profileId, token_hash: hashToken(token), expires_at: expires.toISOString() });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db().update("sessions", { token_hash: hashToken(token) }, { revoked_at: new Date().toISOString() });
  jar.delete(SESSION_COOKIE);
}

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const session = await db().findOne("sessions", { token_hash: hashToken(token) });
  if (!session || session.revoked_at || new Date(session.expires_at) < new Date()) return null;
  const profile = await db().findOne("profiles", { id: session.profile_id });
  if (!profile) return null;
  const membership = await db().findOne("team_memberships", { profile_id: profile.id, active: true });
  return {
    id: profile.id,
    email: profile.email,
    name: profile.full_name,
    role: membership?.role ?? "customer",
    isStaff: Boolean(membership),
  };
});
