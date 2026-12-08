import "server-only";

/**
 * Central, typed view of server configuration. Every integration reads its
 * settings from here so that "is this configured?" has exactly one answer.
 *
 * Rule: in production an unconfigured integration is DISABLED (fails closed).
 * Development adapters only ever activate outside production.
 */

const str = (k: string) => {
  const v = process.env[k];
  return v && v.trim() !== "" ? v.trim() : undefined;
};
const int = (k: string, d: number) => {
  const v = Number.parseInt(process.env[k] ?? "", 10);
  return Number.isFinite(v) && v > 0 ? v : d;
};
const bool = (k: string, d = false) => {
  const v = str(k)?.toLowerCase();
  if (v === undefined) return d;
  return v === "1" || v === "true" || v === "yes";
};
const list = (k: string) =>
  (str(k) ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export const isProduction = process.env.NODE_ENV === "production" && !bool("NORQ_ALLOW_DEV_ADAPTERS");

export const env = {
  appUrl: (str("NEXT_PUBLIC_APP_URL") ?? "http://localhost:3000").replace(/\/$/, ""),
  sessionSecret: str("SESSION_SECRET"),

  supabase: {
    url: str("NEXT_PUBLIC_SUPABASE_URL"),
    anonKey: str("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    serviceRoleKey: str("SUPABASE_SERVICE_ROLE_KEY"),
    storageBucket: str("SUPABASE_STORAGE_BUCKET") ?? "norq-private",
  },

  ai: {
    gatewayKey: str("AI_GATEWAY_API_KEY"),
    // Vercel deployments can authenticate to AI Gateway through OIDC instead of a key.
    oidc: str("VERCEL_OIDC_TOKEN"),
    model: str("NORQ_AI_MODEL"),
    maxRefinements: int("NORQ_PREVIEW_MAX_REFINEMENTS", 3),
    maxPromptChars: int("NORQ_PROMPT_MAX_CHARS", 4000),
    previewRetentionHours: int("NORQ_PREVIEW_RETENTION_HOURS", 72),
    devSample: bool("NORQ_AI_DEV_SAMPLE", true),
  },

  stripe: {
    secretKey: str("STRIPE_SECRET_KEY"),
    webhookSecret: str("STRIPE_WEBHOOK_SECRET"),
    allowLive: bool("STRIPE_ALLOW_LIVE_MODE"),
    sessionExpiryMinutes: int("STRIPE_CHECKOUT_EXPIRY_MINUTES", 60),
  },

  email: {
    resendKey: str("RESEND_API_KEY"),
    from: str("EMAIL_FROM"), // e.g. "NORQ <projects@norq.si>" — must be a verified Resend sender
    replyTo: str("EMAIL_REPLY_TO"),
    teamRecipients: list("NORQ_TEAM_NOTIFICATION_EMAILS"),
  },

  auth: {
    bootstrapAdmins: list("NORQ_BOOTSTRAP_ADMIN_EMAILS").map((e) => e.toLowerCase()),
    magicLinkMinutes: int("NORQ_MAGIC_LINK_MINUTES", 20),
    sessionDays: int("NORQ_SESSION_DAYS", 14),
    proposalLinkDays: int("NORQ_PROPOSAL_LINK_DAYS", 30),
  },

  rateLimit: {
    upstashUrl: str("UPSTASH_REDIS_REST_URL"),
    upstashToken: str("UPSTASH_REDIS_REST_TOKEN"),
    previewPerHour: int("NORQ_RATE_PREVIEW_PER_HOUR", 12),
    submitPerHour: int("NORQ_RATE_SUBMIT_PER_HOUR", 5),
    signInPerHour: int("NORQ_RATE_SIGNIN_PER_HOUR", 6),
  },

  uploads: {
    // Customer uploads stay off until a scanning/quarantine process exists.
    enabled: bool("NORQ_CUSTOMER_UPLOADS_ENABLED"),
    scanningConfirmed: bool("NORQ_FILE_SCANNING_CONFIGURED"),
    maxBytes: int("NORQ_UPLOAD_MAX_BYTES", 10 * 1024 * 1024),
  },

  cronSecret: str("CRON_SECRET"),
  dataDir: str("NORQ_DEV_DATA_DIR") ?? ".data",
} as const;

export const features = {
  supabase: Boolean(env.supabase.url && env.supabase.anonKey && env.supabase.serviceRoleKey),
  ai: Boolean(env.ai.model && (env.ai.gatewayKey || env.ai.oidc)),
  aiDevSample: !isProduction && env.ai.devSample,
  stripe: Boolean(env.stripe.secretKey && env.stripe.webhookSecret),
  email: Boolean(env.email.resendKey && env.email.from),
  devAdapters: !isProduction,
  get customerUploads() {
    return env.uploads.enabled && env.uploads.scanningConfirmed && (features.supabase || !isProduction);
  },
};

export function sessionSecret(): string {
  if (env.sessionSecret && env.sessionSecret.length >= 32) return env.sessionSecret;
  if (isProduction) throw new Error("SESSION_SECRET (32+ chars) is required in production");
  return "dev-only-insecure-session-secret-do-not-use-in-production";
}
