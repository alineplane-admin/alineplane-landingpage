/**
 * Scan explorer. Panels are static HTML (generated from scripts/scans.json);
 * without JS they simply stack. This adds the repo picker, the approve step,
 * and an architecture view drawn from the same rows.
 */
(function () {
  "use strict";

  const root = document.querySelector("[data-explorer]");
  if (!root) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = window.matchMedia("(max-width: 760px)");
  const panels = [...root.querySelectorAll(".scan")];
  const tablist = root.querySelector("[data-scan-tabs]");
  const diagram = root.querySelector("[data-diagram]");
  const actions = root.querySelector("[data-actions]");
  const status = root.querySelector("[data-status]");
  const approveBtn = root.querySelector("[data-approve]");
  const viewBtn = root.querySelector("[data-view]");
  const nextLink = root.querySelector("[data-next]");
  const stages = [...document.querySelectorAll("[data-stages] [data-stage]")];
  const LABEL = { planned: "Planned", creating: "Creating", ready: "Ready" };
  // Data stores first, then migrations, then the thing that needs them.
  const ORDER = { Database: 0, ObjectStore: 0, Cache: 1, Broker: 1, Job: 2, Workload: 3 };

  let current = null;
  let showDiagram = false;
  let approved = false;
  let timers = [];

  const later = (ms, fn) => timers.push(window.setTimeout(fn, ms));
  const stopTimers = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };
  const rowsOf = (panel) => [...panel.querySelectorAll(".trace")];
  const claimsOf = (panel) => rowsOf(panel).filter((r) => r.dataset.claim);
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

  function setStage(now, allDone) {
    const index = stages.findIndex((s) => s.dataset.stage === now);
    stages.forEach((s, i) => {
      s.classList.toggle("is-done", i < index || Boolean(allDone));
      s.classList.toggle("is-now", i === index && !allDone);
      if (i === index) s.setAttribute("aria-current", "step");
      else s.removeAttribute("aria-current");
    });
  }

  function setRow(row, state) {
    row.dataset.state = state;
    row.querySelector(".trace-state").textContent = LABEL[state];
  }

  function setApprove(label, primary) {
    approveBtn.textContent = label;
    approveBtn.classList.toggle("btn-primary", primary);
    approveBtn.classList.toggle("btn-ghost", !primary);
  }

  /* Plan, approve, build -------------------------------------------------- */

  function resetPlan() {
    stopTimers();
    const wasOnNext = document.activeElement === nextLink;
    const claims = claimsOf(current);
    const gaps = rowsOf(current).length - claims.length;
    approved = false;
    claims.forEach((r) => setRow(r, "planned"));
    nextLink.hidden = true;
    viewBtn.hidden = current.hasAttribute("data-thin");
    approveBtn.hidden = claims.length === 0;
    setApprove("Approve plan", true);
    if (wasOnNext) approveBtn.focus();

    if (!claims.length) {
      status.textContent = "Nothing to approve. We don’t parse .NET yet, so this repo gets a thin plan instead of a guessed one. We pulled these lines by hand.";
      setStage("plan");
    } else {
      status.textContent = `Nothing exists yet. ${plural(claims.length, "resource")} planned${gaps ? `, and ${gaps} we can’t provision yet` : ""}.`;
      setStage("approve");
    }
    drawDiagram();
  }

  function finishBuild() {
    const claims = claimsOf(current);
    claims.forEach((r) => setRow(r, "ready"));
    status.textContent = `All ${claims.length} ready in the ${current.dataset.cloud} account. From here, we keep them running.`;
    setApprove("Start over", false);
    nextLink.hidden = false;
    setStage("build", true);
    drawDiagram();
  }

  function approve() {
    if (approved) return resetPlan();
    approved = true;
    const claims = claimsOf(current).sort((a, b) => ORDER[a.dataset.claim] - ORDER[b.dataset.claim]);
    setStage("build");
    if (reduced.matches) return finishBuild();
    status.textContent = `Approved. Crossplane is creating ${plural(claims.length, "resource")} in the ${current.dataset.cloud} account.`;
    setApprove("Start over", false);
    claims.forEach((r, i) => {
      later(250 + i * 520, () => { setRow(r, "creating"); drawDiagram(); });
      later(1150 + i * 520, () => { setRow(r, "ready"); drawDiagram(); });
    });
    later(1500 + (claims.length - 1) * 520, finishBuild);
  }

  /* Architecture view ----------------------------------------------------- */

  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const CLASS = { creating: "is-creating", ready: "is-ready", gap: "is-off" };

  function node(x, y, w, title, sub, state) {
    return `<rect class="dg-node ${CLASS[state] || ""}" x="${x}" y="${y}" width="${w}" height="58" rx="8"/>` +
      `<text class="dg-t" x="${x + 14}" y="${y + 25}">${esc(title)}</text>` +
      `<text class="dg-s" x="${x + 14}" y="${y + 45}">${esc(sub)}</text>`;
  }

  function subtitle(row) {
    return row.dataset.state === "gap" ? "Can’t provision yet" : `${row.dataset.note}${row.dataset.state === "planned" ? "" : `, ${row.dataset.state}`}`;
  }

  function drawDiagram() {
    if (!showDiagram) return;
    const rows = rowsOf(current);
    const cloud = current.dataset.cloud;
    const regulated = current.dataset.compliance;
    const web = rows.find((r) => r.dataset.claim === "Workload");
    const job = rows.find((r) => r.dataset.claim === "Job");
    const stores = rows.filter((r) => r !== web && r !== job);
    if (!web) return;

    const cluster = regulated ? `Dedicated cluster for ${regulated}` : "Shared cluster, your own namespace";
    const owned = regulated ? "Yours too: KMS keys, IAM roles, monitoring, state bucket" : "";
    const draw = (r, x, y, w) => node(x, y, w, r.dataset.res, subtitle(r), r.dataset.state);
    let W, H, body;

    if (narrow.matches) {
      W = 350;
      const list = [...(job ? [job] : []), ...stores];
      const top = 158;
      const first = top + 156;
      H = first + list.length * 70 + (owned ? 52 : 10);
      const spine = 28;
      const lastY = first + (list.length - 1) * 70 + 29;
      body =
        node(0, 1, 349, "Alineplane control plane", cluster) +
        `<path class="dg-edge is-trust" d="M28 60V${top}"/><text class="dg-s is-trust" x="42" y="${top - 60}">Federated role,</text><text class="dg-s is-trust" x="42" y="${top - 41}">no stored keys</text>` +
        `<rect class="dg-box is-account" x="1" y="${top}" width="348" height="${H - top - 2}" rx="10"/>` +
        `<text class="dg-s is-account" x="16" y="${top + 25}">Your ${cloud} account</text>` +
        `<path class="dg-edge" d="M260 ${top - 24}V${top + 40}"/><text class="dg-t" x="214" y="${top - 38}">Your users</text>` +
        `<path class="dg-edge" d="M${spine} ${top + 98}V${lastY}"/>` +
        draw(web, 16, top + 40, 318) +
        list.map((r, i) => {
          const y = first + i * 70;
          return `<path class="dg-edge ${r.dataset.state === "gap" ? "is-off" : ""}" d="M${spine} ${y + 29}H52"/>${draw(r, 52, y, 282)}`;
        }).join("") +
        (owned ? `<text class="dg-s" x="16" y="${H - 38}">Yours too: KMS keys, IAM roles,</text><text class="dg-s" x="16" y="${H - 19}">monitoring, state bucket</text>` : "");
    } else {
      W = 880;
      const top = 108;
      const storesH = stores.length * 58 + (stores.length - 1) * 14;
      const leftH = job ? 58 * 2 + 32 : 58;
      const inner = Math.max(storesH, leftH, 130);
      H = top + 46 + inner + (owned ? 56 : 24);
      const mid = top + 46 + inner / 2;
      const webY = job ? mid - leftH / 2 : mid - 29;
      const y0 = mid - storesH / 2;
      body =
        node(1, 1, 300, "Alineplane control plane", cluster) +
        `<path class="dg-edge is-trust" d="M301 30H720Q732 30 732 42V${top}"/><text class="dg-s is-trust" x="322" y="21">Federated role, no stored keys</text>` +
        `<rect class="dg-box is-account" x="170" y="${top}" width="709" height="${H - top - 2}" rx="10"/>` +
        `<text class="dg-s is-account" x="190" y="${top + 27}">Your ${cloud} account</text>` +
        `<text class="dg-t" x="1" y="${webY + 25}">Your users</text><text class="dg-s" x="1" y="${webY + 45}">HTTPS</text>` +
        `<path class="dg-edge" d="M92 ${webY + 29}H198"/>` +
        stores.map((r, i) => {
          const y = y0 + i * 72 + 29;
          return `<path class="dg-edge ${r.dataset.state === "gap" ? "is-off" : ""}" d="M440 ${webY + 29}C510 ${webY + 29} 510 ${y} 580 ${y}"/>`;
        }).join("") +
        (job ? `<path class="dg-edge" d="M320 ${webY + 58}v32"/>${draw(job, 198, webY + 90, 242)}` : "") +
        draw(web, 198, webY, 242) +
        stores.map((r, i) => draw(r, 580, y0 + i * 72, 276)).join("") +
        (owned ? `<text class="dg-s" x="198" y="${H - 20}">${owned}</text>` : "");
    }

    const label = `Architecture for this plan: users reach ${web.dataset.res} in your ${cloud} account, which connects to ` +
      `${stores.map((r) => r.dataset.res + (r.dataset.state === "gap" ? " (not provisionable yet)" : "")).join(", ")}. ` +
      `The Alineplane control plane, on a ${cluster.toLowerCase()}, reaches the account through a federated role.`;
    diagram.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${body}</svg>`;
  }

  function setView(on) {
    showDiagram = on && !current.hasAttribute("data-thin");
    root.classList.toggle("is-diagram", showDiagram);
    diagram.hidden = !showDiagram;
    viewBtn.setAttribute("aria-pressed", String(showDiagram));
    drawDiagram();
  }

  /* Repo picker ----------------------------------------------------------- */

  function read(panel) {
    panel.classList.remove("is-reading");
    void panel.offsetWidth;
    panel.classList.add("is-reading");
  }

  function select(panel, options) {
    const { focus, animate } = options || {};
    const keepDiagram = showDiagram;
    current = panel;
    panels.forEach((p, i) => {
      const on = p === panel;
      p.hidden = !on;
      tabs[i].setAttribute("aria-selected", String(on));
      tabs[i].tabIndex = on ? 0 : -1;
      if (on && focus) tabs[i].focus();
    });
    setView(keepDiagram);
    resetPlan();
    if (animate) read(panel);
  }

  tablist.setAttribute("role", "tablist");
  const tabs = panels.map((panel) => {
    const name = panel.querySelector("h3").textContent.split("/")[1];
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = "scan-tab";
    tab.id = `tab-${panel.id}`;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panel.id);
    const title = document.createElement("strong");
    title.textContent = name;
    const meta = document.createElement("span");
    meta.textContent = [panel.dataset.cloud, panel.dataset.compliance || (panel.hasAttribute("data-thin") ? "Thin plan" : "")].filter(Boolean).join(", ");
    tab.append(title, meta);
    tab.addEventListener("click", () => select(panel, { animate: true }));
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    rowsOf(panel).forEach((r, i) => r.style.setProperty("--i", i));
    tablist.append(tab);
    return tab;
  });

  tablist.addEventListener("keydown", (event) => {
    const i = panels.indexOf(current);
    const last = panels.length - 1;
    const to = {
      ArrowRight: i === last ? 0 : i + 1,
      ArrowDown: i === last ? 0 : i + 1,
      ArrowLeft: i === 0 ? last : i - 1,
      ArrowUp: i === 0 ? last : i - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    select(panels[to], { focus: true, animate: true });
  });

  approveBtn.addEventListener("click", approve);
  viewBtn.addEventListener("click", () => setView(!showDiagram));
  narrow.addEventListener("change", drawDiagram);

  root.classList.add("is-ready");
  actions.hidden = false;
  select(panels[0]);

  if (!reduced.matches && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      observer.disconnect();
      read(current);
    }, { threshold: 0.25 });
    observer.observe(root);
  }
})();
