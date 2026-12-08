/** Remove obvious secrets before a prompt is sent to a model or stored. */
const PATTERNS: [RegExp, string][] = [
  [/\b(sk|pk|rk)[-_](live|test|proj)?[-_]?[A-Za-z0-9]{16,}\b/g, "[redacted key]"],
  [/\bgh[pousr]_[A-Za-z0-9]{20,}\b/g, "[redacted token]"],
  [/\bAKIA[0-9A-Z]{16}\b/g, "[redacted key]"],
  [/\b(?:\d[ -]?){13,19}\b/g, "[redacted number]"],
  [/(password|passwd|pwd)\s*[:=]\s*\S+/gi, "$1: [redacted]"],
];

export function redactSecrets(input: string) {
  let out = input;
  let redacted = false;
  for (const [re, rep] of PATTERNS) {
    const next = out.replace(re, rep);
    if (next !== out) redacted = true;
    out = next;
  }
  return { text: out, redacted };
}

/** Strip control characters and normalise whitespace. */
export function cleanText(input: string) {
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").replace(/\r\n/g, "\n").trim();
}
