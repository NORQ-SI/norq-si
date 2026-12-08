import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { sessionSecret } from "@/lib/env";

/** 256-bit URL-safe random token. Only its hash is ever stored. */
export function newToken() {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string) {
  return createHmac("sha256", sessionSecret()).update(token).digest("hex");
}

export function hashIp(ip: string | null) {
  if (!ip) return null;
  return createHash("sha256").update(`${sessionSecret()}:${ip}`).digest("hex").slice(0, 32);
}

export function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** Non-sequential, human-friendly reference, e.g. NQ-7KD4-M2XP. No ambiguous characters. */
export function newProjectReference() {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(8);
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]);
  return `NQ-${chars.slice(0, 4).join("")}-${chars.slice(4).join("")}`;
}
