// Dev helper: captures key screens at desktop and mobile widths for visual review.
// Usage: BASE=http://localhost:3300 DATA=.data-test node scripts/screenshots.mjs /tmp/shots
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://localhost:3300";
const out = process.argv[2] ?? "/tmp/shots";
const dbFile = path.join(process.env.DATA ?? ".data-test", "dev-db.json");
fs.mkdirSync(out, { recursive: true });

const mail = (to, template) => {
  const db = JSON.parse(fs.readFileSync(dbFile, "utf8"));
  const m = db.notifications.filter((n) => n.recipient === to && n.template === template).at(-1);
  const u = new URL(m.body_html.match(/href="(http[^"]+)"/)[1].replace(/&amp;/g, "&"));
  return base + u.pathname + u.search;
};

const browser = await chromium.launch({ executablePath: process.env.PW_CHROME });
for (const [label, viewport] of [["desktop", { width: 1440, height: 900 }], ["mobile", { width: 390, height: 844 }]]) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const shot = async (name, full = true) => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    await page.screenshot({ path: `${out}/${label}-${name}.png`, fullPage: full });
    console.log(`${label}-${name}`, overflow ? "OVERFLOW" : "ok");
  };
  await page.goto(base + "/");
  await shot("home");
  await page.getByRole("button", { name: "Automate my business" }).click();
  await page.getByRole("button", { name: "Explore my request" }).click();
  await page.waitForURL("**/workspace");
  await page.getByRole("article").first().waitFor();
  await page.waitForTimeout(800);
  await shot("workspace");
  await page.goto(base + "/submit-project");
  await shot("submit");
  await page.goto(base + "/sign-in");
  await page.getByLabel("Email address").fill("admin@norq.test");
  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await page.getByRole("heading", { name: "Check your email" }).waitFor();
  await page.goto(mail("admin@norq.test", "magic_link"));
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/auth"));
  await page.goto(base + "/admin");
  await shot("admin-overview");
  await page.goto(base + "/admin/projects");
  await page.getByRole("link", { name: /^NQ-/ }).first().click();
  await page.waitForURL(/admin\/projects\/.+/);
  await shot("admin-project");
  await page.goto(base + "/admin/settings");
  await shot("admin-settings");
  await ctx.clearCookies();
  await page.goto(mail("customer@norq.test", "quote_delivery"));
  await shot("proposal");
  await page.goto(mail("customer@norq.test", "progress_update"));
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/dashboard/**");
  await shot("customer-project");
  await page.goto(base + "/privacy");
  await shot("privacy", false);
  await ctx.close();
}
await browser.close();
