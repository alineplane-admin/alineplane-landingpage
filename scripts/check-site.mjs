#!/usr/bin/env node
/**
 * Drives every interactive control in a real browser, at desktop and mobile
 * sizes. The lead endpoint is intercepted, so nothing is ever submitted.
 *
 *   python3 -m http.server 8000 &
 *   node scripts/check-site.mjs [http://localhost:8000/]
 *
 * BROWSER=chromium (default), firefox, or webkit. CHROME=1 uses installed Chrome.
 */
import assert from "node:assert/strict";
import * as playwright from "playwright";

const url = process.argv[2] || "http://localhost:8000/";
const engine = playwright[process.env.BROWSER || "chromium"];
const browser = await engine.launch(process.env.CHROME ? { channel: "chrome" } : {});
const VIEWPORTS = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };
let passed = 0;

async function check(name, fn) {
  await fn();
  passed += 1;
  console.log(`ok   ${name}`);
}

for (const [size, viewport] of Object.entries(VIEWPORTS)) {
  const context = await browser.newContext({ viewport, hasTouch: size === "mobile" });
  const page = await context.newPage();
  const problems = [];
  const leads = [];
  let reply = { status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: '{"ok":true}' };
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && problems.push(`console ${m.type()}: ${m.text()}`));
  page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
  page.on("requestfailed", (r) => problems.push(`request failed: ${r.url()}`));
  page.on("response", (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
  await page.route("https://script.google.com/**", (route) => {
    leads.push(JSON.parse(route.request().postData()));
    return route.fulfill(reply);
  });
  const text = (sel) => page.locator(sel).first().innerText();
  const visible = (sel) => page.locator(sel).first().isVisible();
  const t = (name, fn) => check(`${size}: ${name}`, fn);

  await page.goto(url);
  await page.waitForLoadState("networkidle");

  await t("hero runway messaging", async () => {
    assert.equal(await text("#hero-title"), "Ready to launch? We lay the runway to production.");
    assert.match(await text(".lede"), /sets up production infrastructure in your own cloud/);
    assert.match(await text(".lede"), /SOC 2 controls are included on Standard and up/);
    assert.doesNotMatch(await text(".lede"), /sets up SOC 2-ready infrastructure/);
    assert.match(await page.title(), /Ready to launch\? We lay the runway to production/);
  });

  await t("hero: single primary CTA, security proof, risk line", async () => {
    assert.equal(await page.locator(".hero .btn-primary").count(), 1);
    assert.equal(await text(".hero .btn-primary"), "Get my plan");
    assert.equal(await page.locator('.hero a[data-cohort="founding"]').count(), 0);
    assert.equal(await page.locator(".hero .proof-link").getAttribute("href"), "#security-proof");
    assert.match(await text(".hero .proof-link"), /See exactly what we deploy/);
    assert.ok(await page.locator("#security-proof").count());
    assert.match(await text("#hero-fine"), /no credit card/);
    assert.match(await text("#hero-fine"), /Azure first.*AWS and GCP/);
    assert.equal(await page.locator(".hero .cohort-badge").getAttribute("href"), "#founding");
    assert.ok(await visible('.hero a[data-event="watch_demo_click"]'));
    assert.equal(await page.locator('#founding a[data-cohort="founding"]').count(), 1);
  });

  await t("founder strip and easy-to-start row", async () => {
    assert.match(await text("#built-by-title"), /Built by/i);
    assert.match(await text("#built-by"), /Srihari Nagaram/);
    assert.match(await text("#built-by"), /Kubestronaut/);
    assert.match(await text("#built-by"), /Organizer of Cloud Native Austin and active in the KCD Texas community/);
    assert.equal(
      await page.locator('#built-by a[href="https://www.linkedin.com/in/srihari-nagaram"]').count(),
      1,
    );
    assert.match(await text("#no-risk-title"), /Easy to start/i);
    const items = await page.$$eval(".no-risk li", (lis) => lis.map((li) => li.textContent.trim()));
    assert.equal(items.length, 3);
    assert.match(items[0], /Free, read-only repo scan, no credit card/);
    assert.match(items[1], /Everything runs in your own cloud account, and you keep it if you leave/);
    assert.match(items[2], /Month-to-month.*30 days/);
  });

  await t("privacy link, form consent, and Austin footer", async () => {
    assert.equal(await page.locator('footer a[href="/privacy.html"]').count(), 1);
    assert.match(await text("footer p"), /Austin, Texas/);
    assert.match(await text(".form-consent"), /We’ll use your details to reply about your request/);
    assert.equal(await page.locator('.form-consent a[href="/privacy.html"]').count(), 1);
    assert.match(await text(".form-consent a"), /privacy policy/i);
    const privacy = await page.request.get(new URL("/privacy.html", url).href);
    assert.equal(privacy.status(), 200);
    const privacyHtml = await privacy.text();
    assert.match(privacyHtml, /<h1[^>]*>Privacy<\/h1>/);
    assert.match(privacyHtml, /Last updated: December 28, 2026/);
    assert.match(privacyHtml, /Form submissions are sent to Google/);
    assert.match(privacyHtml, /hosted on GitHub Pages/);
    assert.match(privacyHtml, /does not use Google Analytics/i);
    assert.match(privacyHtml, /want us to stop following up/);
    assert.match(privacyHtml, /Austin, Texas/);
    assert.doesNotMatch(privacyHtml, /\bfetch\b|\bdataLayer\b|\bgtag\b|localStorage|sessionStorage|\bB2B\b|\blead\b/i);
  });

  await t("no sideways scroll", async () => {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), 0);
  });

  await t("every in-page link has a target", async () => {
    const missing = await page.$$eval('a[href^="#"]', (as) => as.map((a) => a.hash.slice(1)).filter((id) => !document.getElementById(id)));
    assert.deepEqual(missing, []);
  });

  await t("navigation", async () => {
    if (size === "desktop") {
      await page.locator('.nav a[href="#tiers"]').click();
    } else {
      await page.locator(".menu-toggle").click();
      assert.ok(await visible("#menu"));
      await page.keyboard.press("Escape");
      assert.ok(!(await visible("#menu")));
      await page.locator(".menu-toggle").click();
      await page.locator('#menu a[href="#tiers"]').click();
      assert.ok(!(await visible("#menu")));
    }
    await page.waitForFunction(() => Math.abs(document.getElementById("tiers").getBoundingClientRect().top) < 120);
  });

  await t("explorer: each repo, with arrow keys", async () => {
    await page.locator(".scan-tab").first().click();
    const count = await page.locator(".scan-tab").count();
    assert.equal(count, 6);
    for (let i = 1; i < count; i += 1) {
      await page.keyboard.press("ArrowRight");
      assert.equal(await page.locator(".scan-tab").nth(i).getAttribute("aria-selected"), "true");
      assert.equal(await page.locator(".scan:visible").count(), 1);
    }
    assert.match(await text("[data-status]"), /Nothing to approve/);
    assert.ok(!(await visible("[data-approve]")));
    await page.keyboard.press("Home");
  });

  await t("explorer: nothing is ready before approval, planned resources are after", async () => {
    const states = () => page.$$eval(".scan:not([hidden]) .trace", (rows) => rows.map((r) => r.dataset.state));
    assert.deepEqual(await states(), ["planned", "planned", "planned", "planned", "gap", "gap"]);
    await page.locator("[data-approve]").click();
    await page.waitForFunction(() => /^All 4 ready/.test(document.querySelector("[data-status]").textContent));
    assert.deepEqual(await states(), ["ready", "ready", "ready", "ready", "gap", "gap"]);
    assert.ok(await visible("[data-next]"));
  });

  await t("explorer: architecture view, then start over", async () => {
    await page.locator("[data-view]").click();
    assert.equal(await page.locator(".dg-node.is-ready").count(), 4);
    assert.match(await page.locator("[data-diagram] svg").getAttribute("aria-label"), /PostgreSQL 16/);
    await page.locator("[data-approve]").click();
    assert.equal(await page.locator(".dg-node.is-ready").count(), 0);
    await page.locator("[data-view]").click();
    assert.ok(await visible(".scan:not([hidden]) .traces"));
  });

  await t("drift demo closes the gap", async () => {
    await page.locator("[data-drift-hand]").click();
    assert.equal(await text("[data-actual]"), "replicas: 1");
    await page.waitForFunction(() => document.querySelector("[data-drift]").dataset.state === "aligned");
    assert.equal(await text("[data-actual]"), "replicas: 3");
    await page.locator("[data-drift-plan]").click();
    await page.waitForFunction(() => document.querySelector("[data-drift]").dataset.state === "aligned");
    assert.equal(await text("[data-actual]"), "replicas: 5");
    assert.equal(await text("[data-proof]"), "2 changes since approval");
  });

  await t("cloud switch", async () => {
    await page.locator('input[value="gcp"][name="trust-cloud"]').check({ force: true });
    assert.equal(await text("[data-trust-how]"), "Service account impersonation");
    assert.equal(await text("[data-trust-status]"), "GCP is in preview.");
  });

  await t("tier finder matches the published tiers", async () => {
    const pick = async (mauIndex, needs) => {
      await page.locator("#mau").fill(String(mauIndex));
      for (const box of await page.locator(".finder input[type=checkbox]").all()) {
        await box.setChecked(needs.includes(await box.getAttribute("value")));
      }
      return `${await text("[data-f-tier]")} ${(await text("[data-f-price]")).replace(/\s/g, "")}`;
    };
    assert.equal(await pick(0, []), "Too early for us $0");
    assert.equal(await pick(2, []), "Lightweight $500/mo");
    assert.equal(await pick(2, ["soc2"]), "Standard $2,500/mo");
    assert.equal(await pick(2, ["pci"]), "Standard $2,500/mo");
    assert.equal(await pick(5, []), "Standard $2,500/mo");
    assert.equal(await pick(8, []), "Enterprise $10,000+/mo");
    assert.equal(await pick(5, ["always"]), "Enterprise $10,000+/mo");
    assert.equal(await pick(5, ["hipaa"]), "Standard $2,500/mo");
    assert.match(await text("[data-f-why]"), /priced after review.*BAA support/);
    assert.equal(await page.locator(".tier.is-match").getAttribute("data-tier"), "standard");
  });

  await t("FAQ opens from the keyboard", async () => {
    await page.locator(".faq summary").first().focus();
    await page.keyboard.press("Enter");
    assert.ok(await visible(".faq details[open] p"));
  });

  await t("hero form rejects a bad repo, carries a good one to the review form", async () => {
    await page.locator("#hero-repo").fill("not a repo");
    await page.locator("#repo-form button").click();
    assert.match(await text("#hero-repo-error"), /public GitHub repo/);
    await page.locator("#hero-repo").fill("github.com/acme/app.git");
    await page.locator("#repo-form button").click();
    await page.waitForFunction(() => document.activeElement.id === "name");
    assert.equal(await page.locator("#repo").inputValue(), "https://github.com/acme/app");
  });

  await t("founding cohort CTAs set context; scan CTAs clear only cohort", async () => {
    await page.locator('footer a[data-cohort="founding"]').click();
    assert.match(await text("[data-form-context]"), /Founding Cohort/);
    assert.match(await page.url(), /cohort=founding/);
    await page.locator("[data-cohort-clear]").nth(1).click();
    assert.equal(await page.locator("[data-form-context]").isHidden(), true);
    assert.doesNotMatch(await page.url(), /cohort=/);
    await page.locator('a[data-cohort="founding"]').first().click();
    assert.match(await page.url(), /cohort=founding/);
    await page.locator("[data-cohort-clear]").first().click();
    assert.equal(await page.locator("[data-form-context]").isHidden(), true);
    assert.doesNotMatch(await page.url(), /cohort=/);

    await page.locator("[data-f-cta]").click();
    assert.match(await text("[data-form-context]"), /Standard, 30,000 users, HIPAA/);
    assert.match(await page.url(), /tier=standard.*mau=30000.*needs=hipaa/);
    await page.locator("[data-cohort-clear]").first().click();
    assert.match(await text("[data-form-context]"), /Standard, 30,000 users, HIPAA/);
    assert.match(await page.url(), /tier=standard/);
    assert.match(await page.url(), /mau=30000/);
    assert.match(await page.url(), /needs=hipaa/);

    await page.locator('a[data-cohort="founding"]').first().click();
    assert.match(await page.url(), /cohort=founding/);
    if (!(await visible("[data-next]"))) {
      await page.locator("[data-approve]").click();
      await page.waitForFunction(() => !document.querySelector("[data-next]").hidden);
    }
    await page.locator("[data-next]").click();
    assert.match(await text("[data-form-context]"), /Founding Cohort/);
    assert.match(await page.url(), /cohort=founding/);
  });

  await t("review form validates, reports failure, then sends the same payload shape", async () => {
    await page.locator("[data-f-cta]").click();
    assert.match(await text("[data-form-context]"), /Standard, 30,000 users, HIPAA/);
    const submit = page.locator("#signup-form button[type=submit]");
    await submit.click();
    assert.equal(await text("#name-error"), "Enter your name");
    assert.equal(await page.evaluate(() => document.activeElement.id), "name");
    await page.locator("#name").fill("Test Person");
    await page.locator("#email").fill("test@");
    await page.locator("#company").fill("Acme");
    await submit.click();
    assert.match(await text("#email-error"), /full email address/);
    await page.locator("#email").fill("test@example.com");
    assert.equal(leads.length, 0);

    const good = reply;
    reply = { ...good, body: '{"ok":false}' };
    await submit.click();
    await page.locator("[data-signup-error]").waitFor();
    assert.match(await text("[data-signup-error]"), /didn’t send/);
    const mail = new URL(await page.locator("[data-signup-error] a").getAttribute("href"));
    assert.equal(mail.pathname, "hello@alineplane.com");
    assert.deepEqual(mail.searchParams.get("body").split("\r\n"), [
      "Name: Test Person", "Work email: test@example.com", "Company: Acme", "Cloud: Azure",
      "Repo: https://github.com/acme/app", "Plan: Standard, 30,000 users, HIPAA",
    ]);
    reply = good;
    await submit.click();
    await page.locator("#signup-success").waitFor();
    assert.equal(leads.length, 2);
    const { pageUrl, ...lead } = leads[1];
    assert.deepEqual(lead, { name: "Test Person", email: "test@example.com", company: "Acme", cloud: "azure", repo: "https://github.com/acme/app", source: "book_review" });
    assert.match(pageUrl, /tier=standard&mau=30000&needs=hipaa/);
  });

  await t("no console, page, or network errors", async () => assert.deepEqual(problems, []));
  await context.close();
}

await check("small phones: hero code stays inside its bar, no sideways scroll", async () => {
  for (const width of [320, 340, 360, 375, 390, 430]) {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    const { scroll, past } = await page.evaluate(() => {
      const bar = document.querySelector(".mark-bar");
      const code = bar.querySelector("code").getBoundingClientRect();
      const tip = parseFloat(getComputedStyle(bar, "::after").width);
      // Past about 60% of the tip, the bar is thinner than the text.
      return {
        scroll: document.documentElement.scrollWidth - window.innerWidth,
        past: code.right - (bar.getBoundingClientRect().right + tip * 0.6),
      };
    });
    assert.equal(scroll, 0, `${width}px scrolls sideways`);
    assert.ok(past <= 0, `${width}px: hero code runs ${past}px past its bar`);
    await page.close();
  }
});

await check("reduced motion: approval resolves at once", async () => {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto(url);
  await page.locator("[data-approve]").click();
  assert.match(await page.locator("[data-status]").innerText(), /^All 4 ready/);
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
  await page.close();
});

await check("no JavaScript: all six scans and the tiers are still readable", async () => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(url);
  assert.equal(await page.locator(".scan:visible").count(), 6);
  assert.equal(await page.locator(".tier:visible").count(), 3);
  await context.close();
});

await browser.close();
console.log(`${passed} checks passed`);
