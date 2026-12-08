import "server-only";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { env } from "@/lib/env";
import { UniqueViolation, type Db, type Filter, type Where } from "./index";
import type { TableName, Tables } from "./types";

/**
 * DEVELOPMENT ADAPTER — local JSON file. Never used in production (see db()).
 * Mirrors the unique constraints declared in the SQL migrations so that
 * idempotency logic behaves the same as against Postgres.
 */

const UNIQUE: Partial<Record<TableName, string[][]>> = {
  profiles: [["email"]],
  team_memberships: [["profile_id"]],
  auth_tokens: [["token_hash"]],
  sessions: [["token_hash"]],
  preview_sessions: [["token_hash"]],
  projects: [["reference"]],
  quotes: [["project_id"]],
  quote_versions: [["quote_id", "version"]],
  payments: [["checkout_session_id"]],
  processed_events: [["id"]],
  project_assignments: [["project_id", "profile_id"]],
  app_settings: [["key"]],
};

const KEY: Partial<Record<TableName, string>> = { app_settings: "key" };
const HAS_UPDATED_AT = new Set<TableName>([
  "profiles",
  "preview_sessions",
  "projects",
  "quotes",
  "payments",
]);

type Data = { [K in TableName]?: Tables[K][] };

function matches(row: Record<string, unknown>, where: Record<string, Filter<unknown>> = {}) {
  return Object.entries(where).every(([k, f]) => {
    const v = row[k];
    if (f && typeof f === "object" && "op" in (f as object)) {
      const op = f as { op: string; values?: unknown[]; value?: unknown };
      if (op.op === "in") return op.values!.includes(v);
      if (op.op === "lt") return v !== null && v !== undefined && (v as string | number) < (op.value as string | number);
      if (op.op === "is_null") return v === null || v === undefined;
    }
    if (f === null) return v === null || v === undefined;
    return v === f;
  });
}

export function createDevStore(opts: { file?: string | null } = {}): Db {
  const file = opts.file === null ? null : (opts.file ?? path.join(process.cwd(), env.dataDir, "dev-db.json"));
  let data: Data = {};
  let mtime = 0;

  const load = () => {
    if (!file || !fs.existsSync(file)) return;
    const m = fs.statSync(file).mtimeMs;
    if (m !== mtime) {
      data = JSON.parse(fs.readFileSync(file, "utf8"));
      mtime = m;
    }
  };
  const save = () => {
    if (!file) return;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 1));
    fs.renameSync(tmp, file);
    mtime = fs.statSync(file).mtimeMs;
  };
  const rows = <T extends TableName>(t: T): Tables[T][] => {
    load();
    return (data[t] ??= [] as never) as Tables[T][];
  };
  const clone = <X,>(x: X): X => structuredClone(x);

  const checkUnique = (t: TableName, candidate: Record<string, unknown>, selfIndex = -1) => {
    for (const cols of UNIQUE[t] ?? []) {
      const clash = (rows(t) as unknown as Record<string, unknown>[]).some(
        (r, i) => i !== selfIndex && cols.every((c) => r[c] !== undefined && r[c] !== null && r[c] === candidate[c]),
      );
      if (clash) throw new UniqueViolation(t);
    }
    // Partial unique index: payments_one_paid_per_version
    if (t === "payments" && candidate.status === "paid") {
      const clash = (rows(t) as unknown as Record<string, unknown>[]).some(
        (r, i) => i !== selfIndex && r.status === "paid" && r.quote_version_id === candidate.quote_version_id,
      );
      if (clash) throw new UniqueViolation(t);
    }
  };

  const store: Db = {
    kind: "dev",
    async insert(t, row) {
      const now = new Date().toISOString();
      const full = { ...row } as Record<string, unknown>;
      if (!KEY[t] && !full.id) full.id = randomUUID();
      if (t !== "app_settings" && !full.created_at) full.created_at = now;
      if (HAS_UPDATED_AT.has(t) && !full.updated_at) full.updated_at = now;
      checkUnique(t, full);
      (rows(t) as unknown[]).push(full);
      save();
      return clone(full) as never;
    },
    async findOne(t, where) {
      const r = (rows(t) as unknown as Record<string, unknown>[]).find((x) => matches(x, where as never));
      return r ? (clone(r) as never) : null;
    },
    async findMany(t, where, opts) {
      let out = (rows(t) as unknown as Record<string, unknown>[]).filter((x) => matches(x, (where ?? {}) as never));
      if (opts?.orderBy) {
        const k = opts.orderBy as string;
        const dir = opts.ascending ? 1 : -1;
        out = [...out].sort((a, b) => ((a[k] as string) > (b[k] as string) ? dir : (a[k] as string) < (b[k] as string) ? -dir : 0));
      }
      if (opts?.limit) out = out.slice(0, opts.limit);
      return clone(out) as never;
    },
    async update(t, where, patch) {
      const list = rows(t) as unknown as Record<string, unknown>[];
      const updated: Record<string, unknown>[] = [];
      list.forEach((r, i) => {
        if (!matches(r, where as never)) return;
        const next = { ...r, ...patch } as Record<string, unknown>;
        if (HAS_UPDATED_AT.has(t)) next.updated_at = new Date().toISOString();
        checkUnique(t, next, i);
        list[i] = next;
        updated.push(next);
      });
      if (updated.length) save();
      return clone(updated) as never;
    },
    async remove(t, where) {
      const list = rows(t) as unknown as Record<string, unknown>[];
      const keep = list.filter((r) => !matches(r, where as never));
      const n = list.length - keep.length;
      (data as Record<string, unknown>)[t] = keep;
      if (n) save();
      return n;
    },
    async count(t, where) {
      return (rows(t) as unknown as Record<string, unknown>[]).filter((x) => matches(x, (where ?? {}) as never)).length;
    },
  };
  return store;
}

export type { Where };
