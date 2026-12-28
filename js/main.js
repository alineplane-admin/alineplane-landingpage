/**
 * Google Apps Script web-app URL that receives leads
 * (scripts/leads-apps-script.js in _IDP, see docs/LEADS.md there).
 * When the portal is hosted, point this at POST /api/leads instead.
 */
const SIGNUP_ENDPOINT = "https://script.google.com/macros/s/AKfycbwyi_qurfZS4Ny6D4klfi8mFqtb6paxybg7CeMZSI3MvpDW3w5-TAGc8ovOJBnSbOZ2YQ/exec";

/**
 * Production portal origin, e.g. "https://app.example.com". While empty, the
 * hero "Get my plan" form hands the repo to the review form below instead.
 * Can also be set without editing JS via <meta name="alineplane-portal">.
 */
const PORTAL_ORIGIN = "";

(function () {
  "use strict";

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const $ = (selector, scope) => (scope || document).querySelector(selector);
  const $$ = (selector, scope) => [...(scope || document).querySelectorAll(selector)];
  const REPO_HINT = "Enter a public GitHub repo, like github.com/your-org/your-app";

  /* Analytics ------------------------------------------------------------- */

  function track(eventName, extra) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: eventName }, extra || {}));
    if (typeof window.gtag === "function") window.gtag("event", eventName, extra || {});
  }

  function setupAnalyticsClicks() {
    document.addEventListener("click", (event) => {
      const target = event.target.closest("[data-event]");
      if (!target || target.type === "submit") return;
      track(target.getAttribute("data-event"), {
        href: target.getAttribute("href") || "",
        label: (target.textContent || "").trim(),
      });
    });
  }

  /* Shared form helpers ---------------------------------------------------- */

  /** Accepts "github.com/org/app", "https://github.com/org/app(.git)", etc. */
  function normalizeRepo(raw) {
    const value = String(raw || "").trim().replace(/\/+$/, "").replace(/\.git$/, "");
    const match = value.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+)$/i);
    return match ? `https://github.com/${match[1]}/${match[2]}` : "";
  }

  function setFieldError(input, message) {
    const el = document.getElementById(input.id === "hero-repo" ? "hero-repo-error" : `${input.id}-error`);
    if (message) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
    if (!el) return;
    el.textContent = message || "";
    el.hidden = !message;
  }

  function goTo(el, focusEl) {
    el.scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth" });
    if (focusEl) window.setTimeout(() => focusEl.focus({ preventScroll: true }), reduced.matches ? 0 : 600);
  }

  /* Hero repo form --------------------------------------------------------- */

  function portalOrigin() {
    const meta = $('meta[name="alineplane-portal"]');
    return (PORTAL_ORIGIN || (meta && meta.content) || "").replace(/\/$/, "");
  }

  function setupRepoForm() {
    const form = $("#repo-form");
    const input = $("input", form);
    input.addEventListener("input", () => setFieldError(input, ""));

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const repo = normalizeRepo(input.value);
      if (!repo) {
        setFieldError(input, REPO_HINT);
        input.focus();
        return;
      }
      setFieldError(input, "");
      track("analyze_click", { repo });

      const origin = portalOrigin();
      if (origin) {
        window.location.href = `${origin}${form.dataset.portalPath || "/analyze"}?repo=${encodeURIComponent(repo)}`;
        return;
      }

      // No hosted analyzer yet: carry the repo into the review form.
      const reviewRepo = $("#repo");
      reviewRepo.value = repo;
      setFieldError(reviewRepo, "");
      goTo($("#review"), $("#name"));
    });

    $$("[data-focus-repo]").forEach((link) => link.addEventListener("click", (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: reduced.matches ? "auto" : "smooth" });
      window.setTimeout(() => input.focus({ preventScroll: true }), reduced.matches ? 0 : 600);
    }));
  }

  /* Review form ------------------------------------------------------------ */

  function payloadFromForm(form, source) {
    const data = new FormData(form);
    const text = (key) => String(data.get(key) || "").trim();
    return {
      name: text("name"),
      email: text("email"),
      company: text("company"),
      cloud: text("cloud"),
      repo: text("repo"),
      source,
      pageUrl: window.location.href,
    };
  }

  async function submitLead(form, source) {
    const response = await fetch(SIGNUP_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payloadFromForm(form, source)),
    });
    if (!response.ok && response.type !== "opaque") throw new Error(`Lead endpoint answered ${response.status}`);
    // Apps Script answers 200 even when its own handler reports a failure.
    const result = await response.json().catch(() => null);
    if (result && result.ok === false) throw new Error("Lead endpoint reported a failure");
  }

  function showSendFailure(el, form) {
    const lead = payloadFromForm(form);
    const pick = $("[data-form-context]");
    const body = [
      `Name: ${lead.name}`,
      `Work email: ${lead.email}`,
      `Company: ${lead.company}`,
      `Cloud: ${$("#cloud").selectedOptions[0].textContent.trim()}`,
      lead.repo && `Repo: ${lead.repo}`,
      !pick.hidden && `Plan: ${pick.dataset.label}`,
    ].filter(Boolean).join("\r\n");
    const link = document.createElement("a");
    link.href = `mailto:hello@alineplane.com?subject=${encodeURIComponent(`Infrastructure review for ${lead.company}`)}&body=${encodeURIComponent(body)}`;
    link.textContent = "email hello@alineplane.com";
    el.replaceChildren("That didn’t send. Try again, or ", link, " with your details already filled in.");
    el.hidden = false;
  }

  function fieldProblem(input) {
    const value = input.value.trim();
    if (input.id === "repo") return value && !normalizeRepo(value) ? REPO_HINT : "";
    if (!value) return { name: "Enter your name", email: "Enter your work email", company: "Enter your company" }[input.id];
    if (input.type === "email" && !input.checkValidity()) return "Enter a full email address, like you@company.com";
    return "";
  }

  function setupSignupForm() {
    const form = $("#signup-form");
    const success = $("#signup-success");
    const formError = $("[data-signup-error]", form);
    const button = $("button[type='submit']", form);
    const inputs = ["repo", "name", "email", "company"].map((id) => document.getElementById(id));

    inputs.forEach((input) => {
      input.addEventListener("input", () => input.hasAttribute("aria-invalid") && setFieldError(input, fieldProblem(input)));
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (button.disabled) return;
      formError.hidden = true;

      inputs.forEach((input) => setFieldError(input, fieldProblem(input)));
      const firstBad = inputs.find((input) => input.hasAttribute("aria-invalid"));
      if (firstBad) return firstBad.focus();

      const done = () => {
        track("book_review_submit");
        form.hidden = true;
        success.hidden = false;
        success.focus();
      };
      if ($('input[name="website"]', form).value.trim()) return done();

      button.disabled = true;
      button.textContent = "Sending…";
      try {
        await submitLead(form, "book_review");
        done();
      } catch (err) {
        showSendFailure(formError, form);
        button.disabled = false;
        button.textContent = "Apply or book the scan";
      }
    });
  }

  /* Tier finder ------------------------------------------------------------ */

  const MAU = [500, 2000, 5000, 8000, 15000, 30000, 60000, 90000, 150000];
  const NEED_LABELS = { soc2: "SOC 2", hipaa: "HIPAA", pci: "PCI", always: "24/7 coverage", regions: "multi-region" };
  const TIERS = {
    lightweight: { name: "Lightweight", price: 500 },
    standard: { name: "Standard", price: 2500 },
    enterprise: { name: "Enterprise", price: 10000, plus: true },
  };
  const usd = (n) => `$${n.toLocaleString("en-US")}`;

  function mauLabel(mau) {
    if (mau < 1000) return "Under 1,000";
    return mau.toLocaleString("en-US") + (mau === MAU[MAU.length - 1] ? "+" : "");
  }

  /** Mirrors the published tier table. Change both together. */
  function recommend(mau, needs) {
    const has = (n) => needs.includes(n);
    const regulated = [has("hipaa") && "HIPAA", has("pci") && "PCI"].filter(Boolean).join(" and ");
    const verb = regulated.includes(" and ") ? "are" : "is";

    if (mau >= 100000 || has("always") || has("regions")) {
      const why = [];
      if (has("always") && has("regions")) why.push("24/7 coverage and multiple regions come with Enterprise.");
      else if (has("always")) why.push("24/7 coverage comes with Enterprise.");
      else if (has("regions")) why.push("Multiple regions with geo-replicated data come with Enterprise.");
      else why.push("Past 100,000 users, you’re planning for multiple regions and 99.95% uptime.");
      if (regulated) why.push(`${regulated} ${verb} included, on dedicated clusters.`);
      return { tier: "enterprise", why: why.join(" ") };
    }
    if (regulated) {
      return {
        tier: "standard",
        why: `${regulated} ${verb} available on Standard, priced after review.${has("hipaa") ? " If you need BAA support, that’s on Enterprise." : ""}`,
      };
    }
    if (mau >= 10000) {
      return { tier: "standard", why: "At this size you’re running several services. Standard puts them on managed Kubernetes in a private network." };
    }
    if (has("soc2")) {
      return { tier: "standard", why: "SOC 2 questions come down to private networking, enforced controls, and evidence. Those start at Standard." };
    }
    if (mau < 1000) {
      return { tier: null, why: "Under 1,000 users, a simple app host is cheaper and faster. Take the free analysis and come back when you have traffic." };
    }
    return { tier: "lightweight", why: "You don’t need Kubernetes yet. A container, managed Postgres, and DNS will carry you." };
  }

  function setFormContext(params, label) {
    const box = $("[data-form-context]");
    const url = new URL(window.location.href);
    ["tier", "mau", "needs", "cohort"].forEach((key) => url.searchParams.delete(key));
    Object.entries(params || {}).forEach(([key, value]) => value && url.searchParams.set(key, value));
    // The lead payload already carries pageUrl, so the choice travels with it.
    window.history.replaceState(null, "", url);
    box.hidden = !label;
    box.dataset.label = label || "";
    $("span", box).textContent = label ? `We’ll include your pick: ${label}.` : "";
  }

  const COHORT_LABEL = "January 2027 Founding Cohort — Design Partner";

  function clearCohortContext() {
    const box = $("[data-form-context]");
    const url = new URL(window.location.href);
    url.searchParams.delete("cohort");
    window.history.replaceState(null, "", url);
    if (box.dataset.label !== COHORT_LABEL) return;
    box.hidden = true;
    box.dataset.label = "";
    $("span", box).textContent = "";
  }

  function setupFinder() {
    const finder = $("[data-finder]");
    const range = $("#mau");
    const boxes = $$("input[type='checkbox']", finder);
    const cta = $("[data-f-cta]", finder);
    let state;

    function update() {
      const mau = MAU[Number(range.value)];
      const needs = boxes.filter((b) => b.checked).map((b) => b.value);
      const result = recommend(mau, needs);
      const tier = TIERS[result.tier];
      state = { mau, needs, tier: result.tier };

      $("[data-mau-out]", finder).textContent = mauLabel(mau);
      range.setAttribute("aria-valuetext", mauLabel(mau));
      range.style.setProperty("--fill", `${(Number(range.value) / (MAU.length - 1)) * 100}%`);

      $("[data-f-tier]", finder).textContent = tier ? tier.name : "Too early for us";
      const price = $("[data-f-price]", finder);
      price.textContent = tier ? usd(tier.price) + (tier.plus ? "+" : "") : "$0";
      if (tier) {
        const per = document.createElement("span");
        per.textContent = "/mo";
        price.append(per);
      }
      $("[data-f-why]", finder).textContent = result.why;
      $("[data-f-year]", finder).textContent = !tier ? "" :
        `${tier.plus ? "From " : ""}${usd(tier.price * 12)} a year, against $150k to $220k+ for the hire.` +
        (tier.plus ? "" : ` January 2027 Founding Cohort pays ${usd(tier.price / 2)}/mo for the first 6 months.`);
      cta.textContent = tier ? `Book a scan for ${tier.name}` : "Get the free analysis";
      $$(".tier").forEach((el) => el.classList.toggle("is-match", el.dataset.tier === result.tier));
    }

    const describe = (s) => [
      TIERS[s.tier].name,
      s.mau && `${mauLabel(s.mau)} users`,
      ...(s.needs || []).map((n) => NEED_LABELS[n]),
    ].filter(Boolean).join(", ");

    range.addEventListener("input", update);
    boxes.forEach((b) => b.addEventListener("change", update));
    $("form", finder).addEventListener("submit", (event) => event.preventDefault());
    cta.addEventListener("click", () => {
      if (!state.tier) return setFormContext();
      setFormContext({ tier: state.tier, mau: state.mau, needs: state.needs.join(",") }, describe(state));
    });
    $$("[data-pick]").forEach((link) => link.addEventListener("click", () => {
      setFormContext({ tier: link.dataset.pick }, describe({ tier: link.dataset.pick }));
    }));
    $$("[data-cohort]").forEach((link) => link.addEventListener("click", () => {
      setFormContext({ cohort: link.dataset.cohort }, COHORT_LABEL);
    }));
    // Readiness-scan CTAs clear only a prior founding pick (form note + cohort URL).
    $$("[data-cohort-clear]").forEach((link) => {
      link.addEventListener("click", () => clearCohortContext());
    });
    $("[data-form-context-clear]").addEventListener("click", () => {
      setFormContext();
      $("#repo").focus();
    });

    // Restore a shared or reloaded choice.
    const query = new URLSearchParams(window.location.search);
    const tier = query.get("tier");
    const cohort = query.get("cohort");
    if (Object.prototype.hasOwnProperty.call(TIERS, tier || "")) {
      const index = MAU.indexOf(Number(query.get("mau")));
      const needs = (query.get("needs") || "").split(",").filter((n) => boxes.some((b) => b.value === n));
      if (index >= 0) range.value = String(index);
      boxes.forEach((b) => (b.checked = needs.includes(b.value)));
      const restored = { tier, mau: index >= 0 ? MAU[index] : 0, needs };
      setFormContext({ tier, mau: restored.mau, needs: needs.join(",") }, describe(restored));
    } else if (cohort === "founding") {
      setFormContext({ cohort: "founding" }, COHORT_LABEL);
    }

    finder.hidden = false;
    update();
  }

  /* Drift demo ------------------------------------------------------------- */

  function setupDrift() {
    const root = $("[data-drift]");
    const buttons = $("[data-drift-buttons]", root);
    const log = $("[data-drift-log]", root);
    const desired = $("[data-desired]", root);
    const actual = $("[data-actual]", root);
    const proof = $("[data-proof]", root);
    const pace = () => (reduced.matches ? 500 : 1700);
    let plan = 3;
    let changes = 0;
    let busy = false;

    function setBusy(on) {
      busy = on;
      // aria-disabled keeps keyboard focus where it is.
      $$("button", buttons).forEach((b) => b.setAttribute("aria-disabled", String(on)));
    }
    function record(text) {
      const li = document.createElement("li");
      li.textContent = text;
      log.append(li);
      while (log.children.length > 3) log.firstElementChild.remove();
    }
    function settle(text) {
      changes += 1;
      actual.textContent = `replicas: ${plan}`;
      proof.textContent = `${changes} change${changes === 1 ? "" : "s"} since approval`;
      root.dataset.state = "aligned";
      record(text);
      setBusy(false);
    }

    $("[data-drift-hand]", root).addEventListener("click", () => {
      if (busy) return;
      setBusy(true);
      actual.textContent = "replicas: 1";
      root.dataset.state = "drifted";
      record(`Drift: someone set replicas to 1. The plan says ${plan}.`);
      window.setTimeout(() => settle(`Set back to ${plan}. The plan didn’t change, so nobody had to approve it.`), pace());
    });

    $("[data-drift-plan]", root).addEventListener("click", () => {
      if (busy) return;
      setBusy(true);
      const from = plan;
      plan = plan === 3 ? 5 : 3;
      desired.textContent = `replicas: ${plan}`;
      root.dataset.state = "pending";
      record(`You approved a change from ${from} replicas to ${plan}.`);
      window.setTimeout(() => settle(`Applied. ${plan} replicas are running.`), pace());
    });

    buttons.hidden = false;
  }

  /* Cloud trust switch ------------------------------------------------------ */

  function setupTrust() {
    const root = $("[data-trust]");
    const clouds = {
      azure: ["Your Azure account", "Managed identity", "Azure is where we’re furthest along. AWS and GCP are in preview."],
      aws: ["Your AWS account", "Role assumption", "AWS is in preview."],
      gcp: ["Your GCP account", "Service account impersonation", "GCP is in preview."],
    };
    $$("input[name='trust-cloud']", root).forEach((radio) => radio.addEventListener("change", () => {
      const [name, how, status] = clouds[radio.value];
      $("[data-trust-name]", root).textContent = name;
      $("[data-trust-how]", root).textContent = how;
      $("[data-trust-status]", root).textContent = status;
    }));
    $("[data-trust-switch]", root).hidden = false;
  }

  /* Header, menu, scroll spy ----------------------------------------------- */

  function setupHeader() {
    const header = $(".header");
    const update = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });

    const menu = $("#menu");
    $(".menu-toggle").addEventListener("click", () => menu.showModal());
    $(".menu-close", menu).addEventListener("click", () => menu.close());
    $$("a", menu).forEach((link) => link.addEventListener("click", () => menu.close()));
    window.matchMedia("(min-width: 1021px)").addEventListener("change", (e) => e.matches && menu.open && menu.close());
  }

  function setupScrollSpy() {
    if (!("IntersectionObserver" in window)) return;
    const links = $$(".nav a");
    const observer = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((entry) => {
        links.forEach((link) => {
          if (link.hash === `#${entry.target.id}`) link.setAttribute("aria-current", "true");
          else link.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    $$("main > section").forEach((section) => observer.observe(section));
  }

  /* Reveals, demo embed, terminal, view transitions ------------------------ */

  function setupReveals() {
    const nodes = $$(".reveal, .reveal-left");
    const markReady = () => document.documentElement.classList.add("js-ready");
    if (!nodes.length) {
      markReady();
      return;
    }
    if (reduced.matches || !("IntersectionObserver" in window)) {
      nodes.forEach((el) => el.classList.add("is-in"));
      markReady();
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "10% 0px -4% 0px", threshold: 0.01 });
    // Defer observe to the next frame so first paint isn't blocked by measuring.
    requestAnimationFrame(() => nodes.forEach((el) => observer.observe(el)));
    markReady();
  }

  function setupDemoEmbed() {
    const shell = $("[data-demo-shell]");
    if (!shell) return;
    const VIDEO_ID = "TxvaQ2jGvU4";
    const src = `https://www.youtube-nocookie.com/embed/${VIDEO_ID}?playlist=${VIDEO_ID}&loop=1&mute=1&autoplay=1&playsinline=1&controls=0&modestbranding=1&rel=0`;
    const facade = $("[data-demo-facade]", shell);

    function mount() {
      if (shell.querySelector("iframe")) return;
      const iframe = document.createElement("iframe");
      iframe.src = src;
      iframe.title = "Two-minute Alineplane product demo";
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      iframe.setAttribute("allowfullscreen", "");
      iframe.setAttribute("loading", "lazy");
      shell.replaceChildren(iframe);
    }

    if (reduced.matches) return;

    let armed = false;
    const arm = () => { armed = window.scrollY > 48; };
    window.addEventListener("scroll", arm, { passive: true });
    arm();

    if (!("IntersectionObserver" in window)) {
      window.addEventListener("scroll", () => { if (window.scrollY > 48) mount(); }, { passive: true, once: true });
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (!armed || !entries.some((e) => e.isIntersecting && e.intersectionRatio >= 0.45)) return;
      mount();
      observer.disconnect();
    }, { threshold: [0.45, 0.6, 0.8] });
    observer.observe(shell);
  }

  function setupTerminal() {
    const root = $("[data-terminal]");
    const out = $("[data-terminal-out]", root);
    if (!root || !out || reduced.matches) return;

    const lines = [
      "$ alineplane scan github.com/your-org/your-app",
      "→ reading Dockerfiles, compose files, package manifests…",
      "→ matching lines to cloud resources…",
      "→ plan ready: 6 resources cited, 2 gaps called out",
      "→ nothing created until you approve",
    ];

    let started = false;
    async function run() {
      if (started) return;
      started = true;
      out.textContent = "";
      for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i];
        if (i === 0) {
          out.append("$ ");
          for (const ch of line.slice(2)) {
            out.append(ch);
            await new Promise((r) => setTimeout(r, 16));
          }
        } else {
          await new Promise((r) => setTimeout(r, 280));
          out.append(`\n${line}`);
        }
      }
      // Re-apply lightweight class markers for color without innerHTML thrash.
      out.innerHTML = out.textContent
        .split("\n")
        .map((line, idx) => {
          if (idx === 0) return `<span class="prompt">$</span>${line.slice(1)}`;
          if (line.includes("plan ready")) return `<span class="ok">${line}</span>`;
          return `<span class="out">${line}</span>`;
        })
        .join("\n");
    }

    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      run();
      observer.disconnect();
    }, { threshold: 0.4 });
    observer.observe(root);
  }

  function jumpTo(y) {
    const html = document.documentElement;
    const previous = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";
    window.scrollTo(0, y);
    html.style.scrollBehavior = previous;
  }

  function setupViewTransitions() {
    if (!document.startViewTransition || reduced.matches) return;
    document.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest('a[href^="#"]');
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      if (link.hasAttribute("data-focus-repo")) return;
      const id = link.hash.slice(1);
      if (!id) return;
      const target = document.getElementById(id) || (id === "top" ? document.body : null);
      if (!target) return;
      event.preventDefault();
      const header = $(".header");
      const offset = (header ? header.getBoundingClientRect().height : 0) + 16;
      const go = () => {
        if (id === "top") jumpTo(0);
        else {
          const y = target.getBoundingClientRect().top + window.scrollY - offset;
          jumpTo(Math.max(0, y));
        }
        history.pushState(null, "", id === "top" ? "#" : `#${id}`);
        if (target !== document.body && target.hasAttribute("tabindex")) {
          target.focus({ preventScroll: true });
        }
      };
      document.startViewTransition(go);
    });
  }

  function safeSetup(fn) {
    try { fn(); } catch (_) {
      $$(".reveal, .reveal-left").forEach((el) => el.classList.add("is-in"));
      document.documentElement.classList.remove("js");
    }
  }

  // Reveals first so a later initializer failure cannot leave copy hidden.
  safeSetup(setupReveals);
  safeSetup(setupAnalyticsClicks);
  safeSetup(setupRepoForm);
  safeSetup(setupSignupForm);
  safeSetup(setupFinder);
  safeSetup(setupDrift);
  safeSetup(setupTrust);
  safeSetup(setupHeader);
  safeSetup(setupScrollSpy);
  safeSetup(setupViewTransitions);

  // YouTube + terminal typing wait for intent so first paint stays light.
  let enhanced = false;
  function enhance() {
    if (enhanced) return;
    enhanced = true;
    setupDemoEmbed();
    setupTerminal();
  }
  window.addEventListener("scroll", enhance, { passive: true, once: true });
  window.addEventListener("pointerdown", enhance, { once: true });
  window.setTimeout(enhance, 4000);
})();
