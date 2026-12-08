import fs from "node:fs";
import path from "node:path";
import { expect, type Page } from "@playwright/test";

const DB = path.join(process.cwd(), ".data-test", "dev-db.json");

type Mail = { recipient: string; template: string; body_html: string | null; created_at: string };

/** Reads the development outbox (dev store) to find links that would have been emailed. */
export function latestMail(recipient: string, template: string): Mail {
  const data = JSON.parse(fs.readFileSync(DB, "utf8")) as { notifications?: Mail[] };
  const mails = (data.notifications ?? []).filter((m) => m.recipient === recipient && m.template === template);
  if (!mails.length) throw new Error(`No ${template} mail for ${recipient}`);
  return mails[mails.length - 1];
}

export function linkFrom(mail: Mail, pathPart: string) {
  const m = mail.body_html?.match(new RegExp(`href="(http[^"]*${pathPart}[^"]*)"`));
  if (!m) throw new Error(`No ${pathPart} link in ${mail.template}`);
  return m[1].replace(/&amp;/g, "&");
}

export async function signIn(page: Page, email: string) {
  await page.context().clearCookies();
  await page.goto("/sign-in");
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await page.goto(linkFrom(latestMail(email, "magic_link"), "/auth/verify"));
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/auth"));
}
