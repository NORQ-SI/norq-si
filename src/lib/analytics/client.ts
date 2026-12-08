"use client";

type Props = Partial<Record<"category" | "complexity" | "cta" | "source", string>>;

/** Client event helper. Only allowlisted, non-identifying props. No-op when analytics is off. */
export function track(event: string, props?: Props) {
  if (typeof window === "undefined") return;
  const w = window as unknown as { plausible?: (e: string, o?: { props?: Props }) => void };
  try {
    w.plausible?.(event, props ? { props } : undefined);
  } catch {
    /* analytics must never break the product */
  }
}
