# Alineplane Landing Page Plan

A redesign plan for alineplane.com around the flight-levels mark and a control-plane theme, in a print-and-tower visual language that avoids the usual AI-generated SaaS look. The repo is not changed in this pass.

## Table of Contents

- [Concept](#concept)
- [Visual direction](#visual-direction)
- [Logo and motif](#logo-and-motif)
- [Wireframes](#wireframes)
- [Page outline](#page-outline)
  - [Hero](#hero)
  - [The idea](#the-idea)
  - [How a plan is cleared](#how-a-plan-is-cleared)
  - [Real scans](#real-scans)
  - [Desired, actual, proof](#desired-actual-proof)
  - [Your cloud, pricing, and fit](#your-cloud-pricing-and-fit)
  - [FAQ and close](#faq-and-close)
- [Typography and color](#typography-and-color)
- [Motion](#motion)
- [Mobile](#mobile)
- [Implementation](#implementation)
- [Open questions](#open-questions)

## Concept

Alineplane is the control plane that lines up production infrastructure before traffic arrives. We scan a client's app repos, figure out what each service needs, and pick an architecture for the workload — not only Kubernetes — using our own inference model. You approve a plan. We apply it in your cloud and keep it reconciled.

The new theme is control plane, in both senses at once. In aviation, the tower works in flight levels, separation, clearances, approach, and departure. In the cloud, a control plane holds desired state, admits what may run, schedules it, and reconciles the world to the plan. Alineplane is that overlap: a plan you can read, a clearance you give, and infrastructure that stays lined up.

The name is the idea — a line, a plane, aircraft lined up on parallel levels — and the three-bar mark is that idea made visible. The landing page should feel like a tower briefing: typographic, specific, and calm. It should not feel like a generated SaaS template.

**The narrative in one line:** Design first. Then ship. Nothing is created until you approve. The call to action stays Book a review.

## Visual direction

The current site already has the right palette, Inter Tight, Fraunces italic, and JetBrains Mono. What undercuts it is a set of familiar SaaS patterns: a soft glow behind the hero, a frosted header, a fake product window with an invented spend figure, a three-card problem block, a six-step icon grid, and too many sections that are the same shaped card repeated. The redesign should look like editorial print crossed with an air-traffic strip, not like another AI landing page.

### Do

- Editorial, print-inspired layout: asymmetric columns, generous paper, hairline rules, typography doing the work.
- A flight-strip or departure-board system for plans, scans, and states — monospaced ticks, file:line citations, status as a word.
- One honest diagram of the three levels, drawn as the mark plus labels, not a decorative illustration.
- Ink-forest and paper bands that alternate. Copper used once and loudly: the button, a focus ring, the lead bar, a single rule.
- Plain-spoken first-person plural. No hype. Real analyzer output only.

### Don't

- Purple or blue gradients, glassmorphism, glowing orbs, and floating 3D blobs. The current hero radial and header backdrop blur should go.
- A centered hero over a grid of three icon cards. Emoji bullets. Copy built from Supercharge, Unlock, or Seamless.
- Fake dashboards, browser chrome, traffic-light dots, or invented metrics — including the acme/checkout-api canvas and its $186 figure.
- Endless identical sections. If two blocks share the same card template, merge or restyle one of them.
- Purple, stock icon grids, or a look that could be swapped onto any other startup.

## Logo and motif

_The approved flight-levels mark and lockup. Bars align at the tips: copper, sage, cream. Wordmark is Inter Tight._

Carry the mark through the site as a system, not as a sticker on every block.

- Header and footer: the dark lockup on ink-forest. The mark is wide (viewBox 258×145, about 1.8:1), so it cannot drop into the current 24×24 `.logo-mark` slot. Size the lockup around 168–200px wide in the header; on a narrow screen, use the mark alone at about 36×20, with the wordmark typeset beside it if space allows.
- Hero: a quiet left rail of the three bars, or a small mark above the eyebrow, not a giant decorative monogram behind the type.
- Section dividers: a hairline with three short end-caps in copper, sage, and cream — a typographic rule, not a banner.
- Favicon, apple-touch, and `icon-512`: the existing square treatment in `/workspace/alineplane-assets/flight-levels/favicon-512.png` (bars on ink-forest). The wide mark will muddle at 16px if it is left uncropped.
- Open Graph image: the lockup on ink-forest, with a short line of type if needed. No fake UI.
- Reconciliation micro-animation: the three bars extend from the left until the tips meet. On a plan moving from draft to cleared, they complete one by one — copper, then sage, then cream. If the visitor prefers reduced motion, show the aligned state only.

A proposed mapping of the three bars, for the idea section only. These are labels for the story, not shipped product features or layer names in the product.

| Bar | Proposed name | What it stands for |
|-----|---------------|-------------------|
| Copper, shortest, top | Approach | We read the repo and name what each service needs, cited to a file and line. |
| Sage, middle | Clearance | You review the plan. Nothing is created until you approve. |
| Cream, longest, bottom | Departure | We line up infrastructure in your cloud and keep it reconciled. |

An alternative mapping is the language already on the site: Desired, Actual, Proof. That trio is real product language and may be the better fit for the three states section, with Approach / Clearance / Departure reserved for the method. Which pairing to use is an open question below.

## Wireframes

_Simple structural sketches, not visual design. On a phone, the flight strip stacks under the headline and the page spine becomes one column._

### Hero wireframe

Hero, flush left, with a typographic plan instead of a fake dashboard.

The wireframe shows:
- Full-bleed ink-forest background
- Header with flight-bars logo and "Alineplane" wordmark
- Navigation: How, Scans, Pricing
- Copper "Book a review" button in header
- Eyebrow: "CONTROL PLANE"
- Headline: "Cleared for takeoff."
- Deck: "We line up the control plane before traffic arrives. / You approve the plan. We apply it in your cloud."
- Copper CTA button: "Book a review"
- Secondary line: "Nothing is created until you approve."
- Flight strip section below with monospaced table:
  - Header: "FLIGHT STRIP · PLAN · CITED FROM THE REPO · NOT A PRODUCT SCREENSHOT"
  - Rows showing: WEB service (Dockerfile:1, ACTIVE), WORKER process (Procfile:2, ACTIVE), POSTGRES datastore (package.json:14, ACTIVE), SEARCH gap (package.json:22, FLAGGED)
  - Each row with colored status bar (sage for active, copper for flagged)

### Page spine wireframe

The page spine: fewer sections, alternating ink and paper, one copper rule as a rail.

Sections from top to bottom:
1. **Hero** — Ink ground · headline · flight strip
2. **The idea** — Paper · three labeled bars · one diagram
3. **How a plan is cleared** — Approach, clearance, departure as strips
4. **Real scans** — Public-repo evidence, typographic
5. **Desired / Actual / Proof** — Three states, aligned like flight levels
6. **Your cloud · Pricing · Fit** — Facts, then a compact table
7. **Book a review** — Short ask · copper CTA · the form

Each section has a copper vertical rule on the left side. Dark sections alternate with paper (light) sections.

## Page outline

The live site at https://alineplane.com is a long single page: hero, a three-card problem block, six how-it-works steps, six public-repo scans, three states, account facts, four price tiers, fit, a hire comparison, four evidence cards, FAQ, and a review form. The substance is mostly worth keeping. The shape should get shorter, and the repeated card grids should go. Proposed order below, with draft copy in our voice.

### Hero

**Purpose:** Name the idea and the ask in one screen. Replace "We build it and run it."

**Eyebrow:** Control plane

**Headline:** Cleared for takeoff.

**Deck:** We line up the control plane before traffic arrives.

**CTA:** Book a review

We scan your repos, figure out what each service needs, and match architecture to the workload. You review the plan. We apply it in your cloud. Nothing is created until you approve.

**Visual:** full-bleed ink-forest, no radial glow. Headline flush left, large Inter Tight, with takeoff in Fraunces italic if it still reads cleanly. The flight strip under the lede is clearly a diagram — monospaced rows, cited files, a flagged gap — not browser chrome and not a dollar figure we invented. Secondary line stays "Nothing is created until you approve."

### The idea

**Purpose:** Make the metaphor and the mark mean the same thing. Replaces the three-card problem grid.

**Headline:** Three levels. One plane.

The app can be cheap to start. Production is still a specialist job: sizing data stores, running workers, and answering whether you are ready for a buyer or an auditor. In the air, flight levels keep traffic separated and moving. In the cloud, a control plane holds the desired state and reconciles what is running to it. We are that control plane for a production takeoff. The mark is three bars lined up at the tips.

**Visual:** paper ground, wide margins, one large diagram of the three bars with the proposed labels beside them. No icon cards. If we mention the problem, it is these few sentences, not a numbered trio of traps.

### How a plan is cleared

**Purpose:** Explain the method. Folds the current six steps into three strips that match the mark.

**Headline:** Approach. Clearance. Departure.

| Strip | Draft copy |
|-------|------------|
| 01  Approach | Paste a repo. We read the stack and cite every requirement to a file and line. |
| 02  Clearance | You get a plan: what to run, where, and what we cannot provision yet. You approve it, or you don't. |
| 03  Departure | We apply the plan in your account with a scoped role. Desired, actual, and proof stay in view. |

**Visual:** a departure-board column, not a six-up grid of icons in rounded squares. Identifiers in JetBrains Mono. On a wide screen the board can sit beside a short paragraph; on a phone it is the section. Monitor and right-size stay inside departure, as reconciliation, rather than a fourth or sixth step.

### Real scans

**Purpose:** Show real analyzer output, including gaps and thin plans.

**Headline:** Real repos. Cited plans.

We already point the analyzer at public repositories and show what it actually returns. Where a language is not parsed yet, we say so and draw a thin plan, rather than guessing. That honesty is more useful than a polished fictional checkout app.

**Visual:** keep the six public-repo scans, restyled as flight strips. Drop terminal-window chrome if it starts to look like a fake product. Keep file:line evidence and the flags (no HEALTHCHECK, committed `.env`, unsupported services). Do not invent counts or spend to dress the section.

### Desired, actual, proof

**Purpose:** State what we keep in sync after clearance. This is the product heart.

**Headline:** Desired. Actual. Proof.

The plan you approved is the desired state. What is running in your account is the actual state. The change trail, guardrails, and load evidence are the proof. We keep the three in sync, in one place — not in someone's head, a Slack thread, and a pile of repos. We provide evidence; your auditor certifies you. We never promise a certification date.

**Visual:** three typographic columns aligned like flight levels, labeled with the bars or with monospaced headings. Fold the current four evidence cards (enforced at creation, change trail, control mappings, evidence packages) into the proof column so they do not become another card grid. Short code-like snippets are fine if they read as diagrams, not as a live console.

### Your cloud, pricing, and fit

**Purpose:** Trust, then commercial clarity, without a long mid-page stall.

**Headlines:** Your account. Your bill.  /  A fraction of one platform hire.  /  A good fit if

Compute and data run in your cloud, on your bill. Azure first; AWS and GCP in preview. You grant a scoped role after you approve a plan. We never become the account owner, and we do not need your application or user data. If you leave, the infrastructure stays.

Keep the current tiers (Free Analysis, Lightweight $500/mo, Standard $2,500/mo, Enterprise $10K+/mo) and the honest split of who we are for and who we are not, unless you want those numbers revisited. Present them as a compact table and two short lists, not four equal product cards with a featured badge. The hire-versus-Alineplane comparison can shrink to a few lines under pricing, or come out if it feels like one section too many. The founding-customer offer is an open question.

**Visual:** hairline fact rows on paper; a simple table for tiers; no icon row for clouds or compliance logos we do not have.

### FAQ and close

**Purpose:** Answer the real questions, then ask for the review.

**Headline:** Book a 20-minute infrastructure review.

Keep the current FAQ substance: how we infer requirements, languages we support, approval before create, scoped cloud access, no application data, tenant separation, clouds, spend not included, evidence versus certification, and what happens if you leave. Trim any question that the page above already answers in full.

**Close:** Send the repo if you have one. We'll map it to a tier, reply with a first-pass plan, and show you what the evidence looks like. Free, no commitment. Nothing is created until you approve. The form stays: name, email, repo, cloud. Button label: Book the review.

## Typography and color

| Role | Type |
|------|------|
| Headlines and body | Inter Tight, 400–600. Tight tracking on large type, as the site already does. |
| Accent word | Fraunces italic, used sparingly: one word in the hero, maybe a section kicker. Never a whole paragraph. |
| Strips, citations, status | JetBrains Mono, already loaded. File:line, FL labels, board headings, prices in tables. |
| Buttons | Inter Tight semibold. Copper fill, ink or cream label depending on contrast. No gradient. |

| Color | Hex | Use |
|-------|-----|-----|
| Ink-forest | `#0F1A17` | Hero, header, footer, dark bands, favicon ground. |
| Paper | `#F2EDE3` | Light editorial sections, lockup-on-light, body text on ink as cream. |
| Sage | `#8FB59A` | Cleared or active state, secondary accent, italic word on ink. Not a wash or a glow. |
| Copper | `#C8693B` | The one loud accent: CTA, focus ring, lead bar, a single important rule. |

No purple. Do not add a fifth brand color. Sage should not compete with copper; if a screen has a copper button, sage is for state, not for a second button.

## Motion

Motion should feel like a clearance being written, not like a product reel. Keep it rare, short, and tied to meaning. The existing `prefers-reduced-motion` rules in `css/styles.css` stay, and any new animation honors them.

- The bars extend until their tips align, 400–600ms, once per view, as a reconciliation cue — on first hero paint, or when a strip changes state.
- Flight-strip rows may tick in, top to bottom, like a board updating. No looping shimmer.
- No scroll-jacking, no sticky takeovers, no continuous orb pulse, no parallax blobs.
- Hover on links and buttons is a color shift or a hairline, not a lift shadow or a scale bounce.
- If reduced motion is set, skip entrance motion and show the final aligned mark and fully populated strips.

## Mobile

- The lockup is wide. Below about 860px, prefer mark plus typeset "Alineplane" rather than shrinking the full lockup until the wordmark is unreadable.
- Do not hide the header Book a review button on small screens (today `.header-end .btn-sm` is `display: none` under 560px). Keep a clear path to the form, even if the button moves into the menu.
- Flight strips stack as full-width rows. Let monospaced citations wrap or scroll inside the row; do not force a sideways page scroll.
- Hero type can stay large, but cap line length and keep the deck to two short sentences.
- Pricing table already stacks on small screens; keep that pattern. Form inputs should stay at 16px to avoid iOS zoom.
- Touch targets at least 44px. The skip link and focus rings (copper) stay.

## Implementation

This plan does not change the repo. The site is static HTML, CSS, and JS in https://github.com/alineplane-admin/alineplane-landingpage, deployed by GitHub Pages from `.github/workflows/pages.yml`. Work can stay in that stack: no framework is required for this redesign.

| File | What changes |
|------|--------------|
| `index.html` | New section order and copy. Replace the inline 24×24 rounded-rect logo SVG with the new mark or lockup. Keep the review form, skip link, and structured data, and update titles and OG text to the new headline. |
| `css/styles.css` | Widen or retire `.logo-mark { width: 24px; height: 24px; }`. Drop header `backdrop-filter` and the hero radial glow. Add a flight-strip type system. Reduce shared `.card` usage so sections do not look alike. Keep the forest / paper tokens. |
| `css/ap-scans.css`, `js/ap-scans.js` | Restyle the public-repo scans as strips. Keep real analyzer output. Remove anything that reads as a fake console. |
| `js/main.js` | Bar-alignment and strip entrance motion, gated on reduced motion. Keep the existing menu, form, and reveal logic where it still serves the new layout. |
| Assets | Add lockup and mark SVGs, `favicon-512.png`, apple-touch, and a new `og.png`. Retire the old square header glyph once the new files are in place. |
| `.github/workflows/pages.yml` | The deploy job currently copies only `css`, `js`, `index.html`, `og.png`, `CNAME`, and `.nojekyll`. Any new logo or favicon files must be added to that `cp` list, or they will not go live. |

Header note, specifically: the live logo is already a three-bar hint, drawn as stacked rounded rectangles in a 24×24 viewBox. The approved mark is tapered, staggered, and wide. Stretching it into a square, or leaving the CSS slot at 24×24, will make it look cramped and unlike the asset you picked. The header row needs a wider lockup treatment before the files are swapped in.

Copy to retire or relocate: the invented hero canvas (`acme/checkout-api`, "Est. $186 / mo"), the six-step icon flow, the three problem cards, and the four standalone evidence cards. Keep their facts where they still earn a place, in the idea section, the strips, and Desired / Actual / Proof.

## Open questions

1. Hero headline: use "Cleared for takeoff." as drafted, or a line that leads with "control plane"? The takeoff line is already in use on socials; the current site still says "We build it and run it."
2. Three-bar labels: Approach / Clearance / Departure for the method, and Desired / Actual / Proof for the states? Or one trio everywhere? These names are proposals only.
3. Do the public-repo scans stay as a set of six, or do we show two or three in depth and link the rest?
4. Does the 2-minute demo stay on the page, and if so, where, once the fake hero canvas is gone?
5. Are the current prices, MAU bands, and the founding-customer 50% offer still what you want on the page?
6. Header treatment: dark lockup as a single SVG, or mark SVG plus HTML wordmark in Inter Tight, which is easier to size on small screens?
7. When you are happy with this plan, should the next step be a visual mock of the hero and one inner section, or a direct implementation PR against the static repo?

## References

- [alineplane.com](https://alineplane.com/) — Current live site
- [alineplane-landingpage](https://github.com/alineplane-admin/alineplane-landingpage) — GitHub repo
