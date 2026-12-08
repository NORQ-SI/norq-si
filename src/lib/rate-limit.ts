import "server-only";
import { headers } from "next/headers";
import { env, isProduction } from "@/lib/env";
import { hashIp } from "@/lib/crypto";
import { log } from "@/lib/log";

/**
 * Fixed-window rate limiting. Uses Upstash Redis (REST) when configured so
 * limits hold across serverless instances; otherwise an in-process map,
 * which is adequate for development and single-instance hosting only.
 */
const memory = new Map<string, { count: number; reset: number }>();

export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
}

export async function rateLimit(bucket: string, limit: number, windowSeconds = 3600): Promise<{ ok: boolean; retryAfter: number }> {
  if (process.env.NORQ_DISABLE_RATE_LIMIT === "true" && !isProduction) return { ok: true, retryAfter: 0 };
  const id = hashIp(await clientIp()) ?? "unknown";
  const key = `norq:rl:${bucket}:${id}:${Math.floor(Date.now() / 1000 / windowSeconds)}`;
  if (env.rateLimit.upstashUrl && env.rateLimit.upstashToken) {
    try {
      const res = await fetch(`${env.rateLimit.upstashUrl}/pipeline`, {
        method: "POST",
        headers: { Authorization: `Bearer ${env.rateLimit.upstashToken}`, "Content-Type": "application/json" },
        body: JSON.stringify([
          ["INCR", key],
          ["EXPIRE", key, String(windowSeconds), "NX"],
        ]),
        cache: "no-store",
      });
      const json = (await res.json()) as { result: number }[];
      const count = Number(json[0]?.result ?? 0);
      return { ok: count <= limit, retryAfter: windowSeconds };
    } catch (e) {
      log.error("rate limiter unavailable, falling back to memory", e);
    }
  }
  const now = Date.now();
  const entry = memory.get(key);
  if (!entry || entry.reset < now) {
    memory.set(key, { count: 1, reset: now + windowSeconds * 1000 });
    return { ok: true, retryAfter: 0 };
  }
  entry.count += 1;
  return { ok: entry.count <= limit, retryAfter: Math.ceil((entry.reset - now) / 1000) };
}
