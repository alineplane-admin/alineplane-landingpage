#!/usr/bin/env node
/**
 * Stage publishable static assets into dist/, then harden them with BLA
 * (bla-agents) before GitHub Pages deployment.
 *
 * Source files in the repo stay readable. Only dist/ is protected and uploaded.
 */
import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const stateDirDefault = join(root, ".bla-state");
const reportPath = join(
  process.env.BLA_STATE_DIR || stateDirDefault,
  "harden-report.json",
);

const INTENSITIES = new Set(["stealth", "balanced", "maximum", "bankrupt"]);

const COPY_DIRS = ["css", "js", "assets"];
/** Files the previous Pages copy step treated as required (cp without || true). */
const REQUIRED_FILES = ["index.html", "privacy.html", "og.png", "CNAME", ".nojekyll"];
/** Files the previous Pages copy step skipped when absent (`|| true`). */
const OPTIONAL_FILES = [
  "robots.txt",
  "sitemap.xml",
  "favicon.ico",
  "favicon.svg",
  "apple-touch-icon.png",
  "icon-512.png",
];
const REQUIRED_DIST_FILES = [
  ...REQUIRED_FILES,
  "css/styles.css",
  "css/ap-scans.css",
  "js/main.js",
  "js/ap-scans.js",
  // Self-hosted fonts preloaded by index.html (must ship with Pages).
  "assets/fonts/inter-tight-latin.woff2",
  "assets/fonts/jetbrains-mono-latin.woff2",
];
/** HTML/JS artifacts BLA hardens and verifies before publish.
 *  privacy.html is copied via REQUIRED_FILES but left readable (not hardened). */
const HARDEN_TARGETS = ["index.html", "js/main.js", "js/ap-scans.js"];

function loadConfigIntensity() {
  const configPath = join(root, "bla.config.json");
  if (!existsSync(configPath)) return "stealth";
  try {
    const config = JSON.parse(readFileSync(configPath, "utf8"));
    return typeof config.intensity === "string" ? config.intensity : "stealth";
  } catch {
    return "stealth";
  }
}

function byteSize(path) {
  if (!existsSync(path)) return 0;
  return readFileSync(path).byteLength;
}

function measureProtectable() {
  return HARDEN_TARGETS.map((rel) => {
    const path = join(dist, rel);
    return {
      path,
      relativePath: rel,
      bytes: byteSize(path),
    };
  });
}

function copyRequiredFile(file) {
  const src = join(root, file);
  if (!existsSync(src)) {
    throw new Error(`Missing required publish file: ${file}`);
  }
  cpSync(src, join(dist, file));
}

function assertRequiredDistFiles() {
  const missing = REQUIRED_DIST_FILES.filter(
    (rel) => !existsSync(join(dist, rel)),
  );
  if (missing.length > 0) {
    throw new Error(
      `Incomplete dist/ after staging; missing required file(s): ${missing.join(", ")}`,
    );
  }
}

function stageSite() {
  rmSync(dist, { recursive: true, force: true });
  mkdirSync(dist, { recursive: true });

  for (const dir of COPY_DIRS) {
    const src = join(root, dir);
    if (!existsSync(src)) {
      throw new Error(`Missing required directory: ${dir}`);
    }
    cpSync(src, join(dist, dir), { recursive: true });
  }

  for (const file of REQUIRED_FILES) {
    copyRequiredFile(file);
  }

  for (const file of OPTIONAL_FILES) {
    const src = join(root, file);
    if (!existsSync(src)) continue;
    cpSync(src, join(dist, file));
  }

  assertRequiredDistFiles();
}

function harden(intensity) {
  const stateDir = process.env.BLA_STATE_DIR || stateDirDefault;
  mkdirSync(stateDir, { recursive: true });

  const blaBin = join(root, "node_modules", ".bin", "bla-agents");
  const command = existsSync(blaBin) ? blaBin : "npx";
  const args = existsSync(blaBin)
    ? ["harden", "dist", "--intensity", intensity, "--apply", "--json"]
    : [
        "--yes",
        "bla-agents",
        "harden",
        "dist",
        "--intensity",
        intensity,
        "--apply",
        "--json",
      ];

  const result = spawnSync(command, args, {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, BLA_STATE_DIR: stateDir },
    maxBuffer: 16 * 1024 * 1024,
  });

  const stdout = result.stdout || "";
  const stderr = result.stderr || "";
  if (stderr.trim()) process.stderr.write(stderr);

  let report;
  try {
    const start = stdout.indexOf("{");
    const end = stdout.lastIndexOf("}");
    if (start < 0 || end < start) {
      throw new Error("No JSON report in bla-agents output");
    }
    report = JSON.parse(stdout.slice(start, end + 1));
  } catch (error) {
    process.stderr.write(stdout);
    throw new Error(
      `Failed to parse bla-agents JSON report: ${error.message}`,
    );
  }

  writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);

  if (result.status !== 0 && result.status !== null) {
    throw new Error(`bla-agents exited with status ${result.status}`);
  }
  if (!report.overallSuccess) {
    throw new Error(
      `BLA harden failed (overallSuccess=false). See ${reportPath}`,
    );
  }
  if (!report.apply || report.apply.status !== "applied") {
    throw new Error(
      `BLA apply did not promote hardened files: ${JSON.stringify(report.apply)}`,
    );
  }
  if (report.failedCount > 0) {
    throw new Error(`BLA harden reported ${report.failedCount} failed artifact(s)`);
  }

  return report;
}

function verifyArtifacts() {
  const blaBin = join(root, "node_modules", ".bin", "bla-agents");
  const command = existsSync(blaBin) ? blaBin : "npx";

  for (const rel of HARDEN_TARGETS) {
    const target = join("dist", rel);
    const args = existsSync(blaBin)
      ? ["verify", target, "--json"]
      : ["--yes", "bla-agents", "verify", target, "--json"];
    const result = spawnSync(command, args, {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 8 * 1024 * 1024,
    });
    if (result.stderr) process.stderr.write(result.stderr);
    if (result.status !== 0) {
      process.stderr.write(result.stdout || "");
      throw new Error(`bla verify failed for ${target}`);
    }

    const stdout = result.stdout || "";
    const start = stdout.indexOf("{");
    const end = stdout.lastIndexOf("}");
    if (start >= 0 && end > start) {
      const report = JSON.parse(stdout.slice(start, end + 1));
      const score = report.defenseScore ?? report.score;
      if (typeof score === "number" && score < 90) {
        throw new Error(
          `bla verify score ${score} below 90 for ${target}`,
        );
      }
      console.log(`verify ${rel}: defenseScore=${score ?? "n/a"}`);
    } else {
      console.log(`verify ${rel}: ok (exit 0)`);
    }
  }
}

function formatBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KiB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MiB`;
}

function main() {
  const intensity = process.env.BLA_INTENSITY || loadConfigIntensity();
  if (!INTENSITIES.has(intensity)) {
    throw new Error(
      `Invalid BLA intensity "${intensity}". Expected one of: ${[...INTENSITIES].join(", ")}`,
    );
  }

  console.log(`Staging site into dist/ …`);
  stageSite();

  const before = measureProtectable();
  const beforeTotal = before.reduce((sum, item) => sum + item.bytes, 0);
  console.log("Protectable assets before harden:");
  for (const item of before) {
    console.log(`  ${item.relativePath}: ${formatBytes(item.bytes)}`);
  }
  console.log(`  total: ${formatBytes(beforeTotal)}`);

  console.log(`Hardening dist/ with bla-agents (intensity=${intensity}) …`);
  const report = harden(intensity);

  const after = measureProtectable();
  const afterTotal = after.reduce((sum, item) => sum + item.bytes, 0);
  console.log("Protectable assets after harden:");
  for (const item of after) {
    const prior = before.find((b) => b.relativePath === item.relativePath);
    const delta = item.bytes - (prior?.bytes || 0);
    console.log(
      `  ${item.relativePath}: ${formatBytes(item.bytes)} (${delta >= 0 ? "+" : ""}${formatBytes(delta)})`,
    );
  }
  console.log(
    `  total: ${formatBytes(afterTotal)} (${afterTotal - beforeTotal >= 0 ? "+" : ""}${formatBytes(afterTotal - beforeTotal)})`,
  );

  if (report.outputSize) {
    console.log(
      `BLA outputSize: ${report.outputSize.inputBytes} → ${report.outputSize.outputBytes} bytes`,
    );
  }
  console.log(
    `Hardened ${report.hardenedCount} artifact(s); apply=${report.apply.status}`,
  );

  if (process.env.BLA_SKIP_VERIFY !== "1") {
    console.log("Running bla verify on hardened artifacts …");
    verifyArtifacts();
  }

  console.log(`Done. Publish directory: ${dist}`);
  console.log(`Harden report: ${reportPath}`);
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
