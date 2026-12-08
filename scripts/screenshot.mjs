// Dev helper: node scripts/screenshot.mjs <url> <out.png> [width] [height] [fullPage]
import { chromium } from "@playwright/test";
const [url, out, w = "1440", h = "900", full = "1"] = process.argv.slice(2);
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined, executablePath: process.env.PW_CHROME || undefined });
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
await page.goto(url, { waitUntil: "networkidle" });
await page.screenshot({ path: out, fullPage: full === "1" });
const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
console.log(out, overflow ? "HORIZONTAL OVERFLOW" : "no overflow");
await browser.close();
