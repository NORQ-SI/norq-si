import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";
import { UniqueViolation, type Db, type Filter, type Where } from "./index";
import type { TableName } from "./types";

/**
 * PRODUCTION ADAPTER — Supabase Postgres via the service-role key.
 * Server-only. RLS is enabled on every table with no anon/authenticated
 * policies, so the public anon key can read nothing; all access is mediated
 * by server-side authorization in src/lib/dal.ts.
 */

let client: SupabaseClient | null = null;
export function supabaseAdmin(): SupabaseClient {
  if (!client) {
    client = createClient(env.supabase.url!, env.supabase.serviceRoleKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function applyWhere(q: any, where: Where<any> = {}) {
  for (const [k, f] of Object.entries(where) as [string, Filter<unknown>][]) {
    if (f && typeof f === "object" && "op" in (f as object)) {
      const op = f as { op: string; values?: unknown[]; value?: unknown };
      if (op.op === "in") q = q.in(k, op.values!);
      else if (op.op === "lt") q = q.lt(k, op.value);
      else if (op.op === "is_null") q = q.is(k, null);
    } else if (f === null) q = q.is(k, null);
    else q = q.eq(k, f);
  }
  return q;
}

function check<T>(res: { data: T; error: { code?: string; message: string } | null }, table: string): T {
  if (res.error) {
    if (res.error.code === "23505") throw new UniqueViolation(table);
    throw new Error(`Database error on ${table}: ${res.error.message}`);
  }
  return res.data;
}

export function createSupabaseStore(): Db {
  const sb = () => supabaseAdmin();
  return {
    kind: "supabase",
    async insert(t, row) {
      return check(await sb().from(t).insert(row as never).select().single(), t) as never;
    },
    async findOne(t, where) {
      const q = applyWhere(sb().from(t).select("*"), where as never).limit(1);
      const data = check(await q, t) as unknown[];
      return (data[0] ?? null) as never;
    },
    async findMany(t, where, opts) {
      let q = applyWhere(sb().from(t).select("*"), (where ?? {}) as never);
      if (opts?.orderBy) q = q.order(opts.orderBy as string, { ascending: !!opts.ascending });
      if (opts?.limit) q = q.limit(opts.limit);
      return check(await q, t) as never;
    },
    async update(t, where, patch) {
      const q = applyWhere(sb().from(t as TableName).update(patch as never), where as never).select();
      return check(await q, t) as never;
    },
    async remove(t, where) {
      const q = applyWhere(sb().from(t).delete({ count: "exact" }), where as never);
      const res = await q;
      check(res, t);
      return res.count ?? 0;
    },
    async count(t, where) {
      const q = applyWhere(sb().from(t).select("*", { count: "exact", head: true }), (where ?? {}) as never);
      const res = await q;
      check(res, t);
      return res.count ?? 0;
    },
  };
}
