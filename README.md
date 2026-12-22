# Alineplane Landing Page

Landing page for Alineplane, an Internal Developer Platform. It sells the
customer-visible loop: analyze a GitHub repo, review an evidence-backed plan,
provision with guardrails, and keep desired / actual / proof in sync.

## What it covers

- **Hero:** the promise, the repo form, and three real lines of code turning
  into three planned resources.
- **How it works:** scan, plan, approve, build and run. The explorer shows real
  scans of six public repos, each line linked to GitHub at a pinned commit.
  Approving a plan on the page only simulates the build.
- **Drift:** desired, actual and proof, as an interactive illustration.
- **Your account:** scoped role and federated identity per cloud.
- **Compliance:** which controls a plan sets. Alineplane produces evidence;
  it never claims or promises a certification.
- **Pricing:** tier finder plus Lightweight $500, Standard $2,500,
  Enterprise $10K+.
- **Review form:** repo (optional), name, work email, company, cloud provider.

## Design

The page is built from the logo: tapered bars whose tips line up. That shape
carries code into the account in the hero, and recurs in the explorer, drift
and account diagrams. Copper means "needs you", sage means "running".

Inter Tight for text and JetBrains Mono for code, both self-hosted from
`assets/fonts/` with their OFL licences. Colour tokens live on `:root` in
`css/styles.css`. Motion respects `prefers-reduced-motion`.

## Stack

<<<<<<< HEAD
Static HTML, CSS and JS with no runtime dependencies and no deploy build.

```
index.html
css/styles.css         page styles and tokens
css/ap-scans.css       scan explorer
js/main.js             forms, analytics, tier finder, drift demo, menu
js/ap-scans.js         scan explorer
scripts/scans.json     explorer content: repos, pinned commits, cited lines
scripts/scans.mjs      writes the explorer panels into index.html, checks citations
scripts/check-site.mjs browser checks
=======
Plain HTML/CSS/JS sources in git. GitHub Pages deploys a staged `dist/` copy that
is hardened with [BLA (`bla-agents`)](https://bla.tools/) so AI reverse-engineering
agents pay more to reconstruct the shipped assets. Authored source stays readable.

```
index.html
css/styles.css
js/main.js
scripts/prepare-site.mjs   # stage → bla harden (stealth) → verify
bla.config.json            # intensity=stealth, deterministic seed
>>>>>>> 93b597b (Add BLA stealth hardening to the GitHub Pages publish pipeline.)
```

## Running locally (source)

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

<<<<<<< HEAD
## Changing the scans

The panels between the `scans:start` and `scans:end` comments in `index.html`
are generated. Edit `scripts/scans.json`, then:

```bash
node scripts/scans.mjs build
node scripts/scans.mjs verify   # compares every cited line with GitHub
```

## Checking the page

With the local server running:

```bash
npm install && npx playwright install chromium
node scripts/check-site.mjs     # BROWSER=firefox or webkit to switch
```

It uses every control at desktop and mobile sizes and fails on any console,
page or network error. The lead endpoint is mocked, so it never sends a lead.
=======
## Build & harden (deploy artifact)

Requires Node.js `^22.23.4 || >=24`.

```bash
npm ci
npm run build          # copies into dist/, runs bla-agents harden --apply (stealth), verifies
python3 -m http.server 8000 --directory dist
```

Intensity defaults to `stealth` in `bla.config.json` (smallest BLA profile that
still passes Counter-REA gates). Override with `BLA_INTENSITY=balanced` if needed.
Set `BLA_SKIP_VERIFY=1` to skip the post-harden verify step.
>>>>>>> 93b597b (Add BLA stealth hardening to the GitHub Pages publish pipeline.)

## Notes

- The hero "Get my plan" field validates a GitHub URL. With a portal origin set
  (`PORTAL_ORIGIN` in `js/main.js` or `<meta name="alineplane-portal">`) it opens
  `<portal>/analyze?repo=…`; until then it carries the repo into the review form.
- The review form POSTs `{ name, email, company, cloud, repo, source, pageUrl }`
  to `SIGNUP_ENDPOINT` in `js/main.js`, the Apps Script web-app URL (see the
  `_IDP` repo `docs/LEADS.md`). A tier picked on the page travels in `pageUrl`
  as `?tier=`. If sending fails, the form offers a pre-filled email instead.
- Product name ("Alineplane") was formerly a placeholder.
- GitHub Pages uploads only `dist/` (see `.github/workflows/pages.yml`). Source
  files are never overwritten by BLA `--apply`.
