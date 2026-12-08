import { defineConfig, devices } from "@playwright/test";

const PORT = 3200;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    ...(process.env.PW_CHROME ? { launchOptions: { executablePath: process.env.PW_CHROME } } : {}),
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, grepInvert: /@mobile/ },
    { name: "mobile", use: { ...devices["Pixel 7"] }, grep: /@mobile/ },
  ],
  webServer: {
    command: `rm -rf .data-test && pnpm build && pnpm start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 300_000,
    reuseExistingServer: false,
    env: {
      NEXT_PUBLIC_APP_URL: `http://localhost:${PORT}`,
      NORQ_ALLOW_DEV_ADAPTERS: "true",
      NORQ_DEV_DATA_DIR: ".data-test",
      NORQ_DISABLE_RATE_LIMIT: "true",
      NORQ_BOOTSTRAP_ADMIN_EMAILS: "admin@norq.test",
      NORQ_TEAM_NOTIFICATION_EMAILS: "team@norq.test",
      SESSION_SECRET: "e2e-only-session-secret-0123456789abcdef",
      // Ensure no real integrations are hit during E2E.
      AI_GATEWAY_API_KEY: "",
      STRIPE_SECRET_KEY: "",
      RESEND_API_KEY: "",
      NEXT_PUBLIC_SUPABASE_URL: "",
    },
  },
});
