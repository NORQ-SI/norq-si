import "server-only";
import { features, isProduction } from "@/lib/env";
import type { TableName, Tables } from "./types";
import { createDevStore } from "./dev-store";
import { createSupabaseStore } from "./supabase-store";

export type Filter<V> = V | { op: "in"; values: V[] } | { op: "lt"; value: V } | { op: "is_null" };
export type Where<T> = { [K in keyof T]?: Filter<T[K]> };
export interface FindOptions<T> {
  orderBy?: keyof T;
  ascending?: boolean;
  limit?: number;
}

export class UniqueViolation extends Error {
  constructor(public table: string) {
    super(`Unique constraint violated on ${table}`);
  }
}

/**
 * Minimal data-access port. Business logic is written once against this
 * interface; Supabase (Postgres) is the production adapter, and a local JSON
 * file is the clearly-labelled development adapter.
 */
export interface Db {
  readonly kind: "supabase" | "dev";
  insert<T extends TableName>(table: T, row: Partial<Tables[T]>): Promise<Tables[T]>;
  findOne<T extends TableName>(table: T, where: Where<Tables[T]>): Promise<Tables[T] | null>;
  findMany<T extends TableName>(
    table: T,
    where?: Where<Tables[T]>,
    opts?: FindOptions<Tables[T]>,
  ): Promise<Tables[T][]>;
  update<T extends TableName>(
    table: T,
    where: Where<Tables[T]>,
    patch: Partial<Tables[T]>,
  ): Promise<Tables[T][]>;
  remove<T extends TableName>(table: T, where: Where<Tables[T]>): Promise<number>;
  count<T extends TableName>(table: T, where?: Where<Tables[T]>): Promise<number>;
}

export const inList = <V,>(values: V[]) => ({ op: "in" as const, values });
export const lessThan = <V,>(value: V) => ({ op: "lt" as const, value });
export const isNull = () => ({ op: "is_null" as const });

let instance: Db | null = null;

export class NotConfiguredError extends Error {
  constructor(what: string) {
    super(`${what} is not configured`);
  }
}

export function db(): Db {
  if (instance) return instance;
  if (features.supabase) instance = createSupabaseStore();
  else if (!isProduction) instance = createDevStore();
  else throw new NotConfiguredError("Database (Supabase)");
  return instance;
}

/** Test hook: swap the store (e.g. a fresh in-memory dev store). */
export function __setDb(next: Db | null) {
  instance = next;
}
