import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { safeEqual } from "@/lib/crypto";
import { purgeExpiredPreviews } from "@/lib/preview";

/** Retention job (Vercel Cron). Deletes expired anonymous previews, tokens and sessions. */
export async function GET(req: Request) {
  const auth = req.headers.get("authorization") ?? "";
  if (!env.cronSecret || !safeEqual(auth, `Bearer ${env.cronSecret}`)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const result = await purgeExpiredPreviews();
  return NextResponse.json({ ok: true, ...result });
}
