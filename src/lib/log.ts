/** Structured logger that redacts anything that looks like personal or secret data. */
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const SECRETISH = /\b(sk|pk|rk|whsec|re)_(live|test)?_?[A-Za-z0-9]{8,}\b/g;
const BEARER = /Bearer\s+[A-Za-z0-9._-]+/g;

export function redact(input: unknown): string {
  const s = typeof input === "string" ? input : input instanceof Error ? `${input.name}: ${input.message}` : JSON.stringify(input);
  return (s ?? "").replace(EMAIL, "[email]").replace(SECRETISH, "[secret]").replace(BEARER, "Bearer [token]");
}

export const log = {
  info: (msg: string, meta?: unknown) => console.info(`[norq] ${msg}`, meta === undefined ? "" : redact(meta)),
  warn: (msg: string, meta?: unknown) => console.warn(`[norq] ${msg}`, meta === undefined ? "" : redact(meta)),
  error: (msg: string, meta?: unknown) => console.error(`[norq] ${msg}`, meta === undefined ? "" : redact(meta)),
};
