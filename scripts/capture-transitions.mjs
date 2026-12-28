#!/usr/bin/env node
/**
 * Record a short desktop walkthrough of page transitions.
 * Usage: node scripts/capture-transitions.mjs <url> <outfile.webm>
 */
import fs from "node:fs";
import path from "node:path";
import * as playwright from "playwright";

const url = process.argv[2] || "http://localhost:8765/";
const outfile = process.argv[3] || "/opt/cursor/artifacts/transitions-desktop.webm";
fs.mkdirSync(path.dirname(outfile), { recursive: true });

const browser = await playwright.chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: path.dirname(outfile), size: { width: 1440, height: 900 } },
});
const page = await context.newPage();
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(1200);

// Hero brand + demo settle
await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
await page.waitForTimeout(800);

// Scroll through how-it-works (sticky rail + terminal)
await page.locator("#how-it-works").scrollIntoViewIfNeeded();
await page.waitForTimeout(1800);
await page.locator("[data-terminal]").scrollIntoViewIfNeeded();
await page.waitForTimeout(2200);

// Explorer approve animation
await page.locator(".scan-tab").first().click();
await page.waitForTimeout(600);
await page.locator("[data-approve]").click();
await page.waitForFunction(() => /^All 4 ready/.test(document.querySelector("[data-status]")?.textContent || ""));
await page.waitForTimeout(1200);

// Drift interaction
await page.locator("#states").scrollIntoViewIfNeeded();
await page.waitForTimeout(700);
await page.locator("[data-drift-hand]").click();
await page.waitForFunction(() => document.querySelector("[data-drift]")?.dataset.state === "aligned");
await page.waitForTimeout(900);

// Anchor jump with view transition (if available)
await page.locator('.nav a[href="#tiers"]').click();
await page.waitForTimeout(1000);
await page.locator('.header .btn-primary[href="#review"]').click();
await page.waitForTimeout(1000);

const video = page.video();
await context.close();
await browser.close();
const tmp = await video.path();
fs.renameSync(tmp, outfile);
console.log("wrote", outfile);
