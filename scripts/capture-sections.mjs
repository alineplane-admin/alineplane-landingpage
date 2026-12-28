#!/usr/bin/env node
/**
 * Capture desktop (1440x900) and mobile (390x844) screenshots of each main section.
 * Usage: node scripts/capture-sections.mjs <url> <outdir>
 */
import fs from "node:fs";
import path from "node:path";
import * as playwright from "playwright";

const url = process.argv[2] || "http://localhost:8765/";
const outdir = process.argv[3] || "/opt/cursor/artifacts/before";
fs.mkdirSync(outdir, { recursive: true });

const SECTIONS = [
  ["hero", ".hero"],
  ["how", "#how-it-works"],
  ["states", "#states"],
  ["account", "#account"],
  ["compliance", "#compliance"],
  ["tiers", "#tiers"],
  ["fit", "#fit"],
  ["faq", "#faq"],
  ["review", "#review"],
];

const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 390, height: 844 },
};

const browser = await playwright.chromium.launch();

for (const [label, viewport] of Object.entries(VIEWPORTS)) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    hasTouch: label === "mobile",
  });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "networkidle" });
  // Let mark / explorer settle
  await page.waitForTimeout(800);

  for (const [name, sel] of SECTIONS) {
    const loc = page.locator(sel).first();
    if (!(await loc.count())) {
      console.warn(`missing ${sel}`);
      continue;
    }
    await loc.scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    const file = path.join(outdir, `${label}-${name}.png`);
    await loc.screenshot({ path: file });
    console.log("wrote", file);
  }

  // Full first viewport
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  const full = path.join(outdir, `${label}-viewport.png`);
  await page.screenshot({ path: full });
  console.log("wrote", full);
  await context.close();
}

await browser.close();
