/* i18n CI coverage — permanent guard for the bilingual pipeline.
 *
 * Two properties are enforced so that a future evolution of SoninkeGPT cannot
 * silently escape the multilingual quality controls:
 *   1. Every i18n asset (each batch file, the generated catalog, the engine,
 *      the build script and the i18n test suites) is referenced in the path
 *      filters of BOTH the push and pull_request triggers of the validation
 *      workflow. A new batch added without its trigger would otherwise never
 *      be exercised in CI.
 *   2. The generated catalog is byte-for-byte reproducible from the batches,
 *      so the catalog cannot drift from its sources.
 *
 * Adapted from validation/english-inventory-parser-hardening (PR #273 lineage) when
 * it was reused on the bilingual branch: the hard-coded batch count (16 on that
 * branch, 10 here) became a property check, so adding a batch can never silently
 * escape the CI path filters.
 *
 * Run: node tests/i18n-ci-coverage.test.cjs
 */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const ROOT = path.join(__dirname, "..");
const WORKFLOW = path.join(ROOT, ".github", "workflows", "validate-app.yml");
const BATCH_DIR = path.join(ROOT, "i18n-batches");

// ── 1. Path filters ──────────────────────────────────────────────────
function pathBlocks() {
  const blocks = {};
  let current = null;
  let inPaths = false;
  for (const line of fs.readFileSync(WORKFLOW, "utf8").split(/\r?\n/)) {
    const top = line.match(/^  ([A-Za-z_]+):\s*$/);
    if (top) { current = top[1]; inPaths = false; continue; }
    if (current && /^    paths:\s*$/.test(line)) { inPaths = true; continue; }
    if (!inPaths) continue;
    const item = line.match(/^      - "(.+)"\s*$/);
    if (item) {
      (blocks[current] = blocks[current] || []).push(item[1]);
      continue;
    }
    if (/^\S/.test(line)) inPaths = false;
  }
  return blocks;
}

const blocks = pathBlocks();
assert.ok(Array.isArray(blocks.push) && blocks.push.length > 0, "push.paths must exist");
assert.ok(Array.isArray(blocks.pull_request) && blocks.pull_request.length > 0, "pull_request.paths must exist");

const batches = fs.readdirSync(BATCH_DIR).filter((f) => f.endsWith(".json")).sort();
assert.ok(batches.length > 0, `expected at least one i18n batch, got ${batches.length}`);

const required = [
  ...batches.map((f) => `i18n-batches/${f}`),
  "i18n-catalog.js",
  "ui-language.js",
  "scripts/build_i18n_catalog.js",
  "tests/i18n-catalog.test.cjs",
  "tests/i18n-coverage.test.cjs",
  "tests/i18n-runtime.test.cjs",
  "tests/ui-language.test.cjs",
  "tests/i18n-ci-coverage.test.cjs",
  "tests/academy-en.browser.test.cjs",
  "tests/an-dutu-en.browser.test.cjs",
];

for (const trigger of ["push", "pull_request"]) {
  for (const entry of required) {
    assert.ok(
      blocks[trigger].includes(entry),
      `${trigger}.paths must watch "${entry}" — a translation asset escaped CI`
    );
  }
}

// A file watched on push to main must also be watched on pull requests,
// otherwise a PR could modify it without ever running the validation.
for (const entry of blocks.push) {
  assert.ok(
    blocks.pull_request.includes(entry),
    `pull_request.paths must watch "${entry}" (push.paths does) — a PR could bypass CI`
  );
}

// The workflow must also execute the i18n suites, not only watch them.
const workflowText = fs.readFileSync(WORKFLOW, "utf8");
for (const suite of [
  "tests/ui-language.test.cjs",
  "tests/i18n-catalog.test.cjs",
  "tests/i18n-coverage.test.cjs",
  "tests/i18n-runtime.test.cjs",
  "tests/i18n-ci-coverage.test.cjs",
]) {
  assert.ok(workflowText.includes(suite), `workflow must run ${suite}`);
}

// ── 2. Reproducible catalog ──────────────────────────────────────────
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "soninkegpt-i18n-repro-"));
try {
  fs.mkdirSync(path.join(tmp, "scripts"), { recursive: true });
  fs.mkdirSync(path.join(tmp, "i18n-batches"), { recursive: true });
  fs.copyFileSync(
    path.join(ROOT, "scripts", "build_i18n_catalog.js"),
    path.join(tmp, "scripts", "build_i18n_catalog.js")
  );
  for (const f of batches) {
    fs.copyFileSync(path.join(BATCH_DIR, f), path.join(tmp, "i18n-batches", f));
  }
  fs.copyFileSync(path.join(ROOT, "i18n-catalog.js"), path.join(tmp, "i18n-catalog.js"));
  execFileSync(process.execPath, [path.join(tmp, "scripts", "build_i18n_catalog.js")], {
    cwd: tmp,
    stdio: "pipe",
  });
  const regenerated = fs.readFileSync(path.join(tmp, "i18n-catalog.js"), "utf8");
  const current = fs.readFileSync(path.join(ROOT, "i18n-catalog.js"), "utf8");
  assert.equal(
    regenerated,
    current,
    "i18n-catalog.js is not reproducible from i18n-batches/ — rebuild it with node scripts/build_i18n_catalog.js"
  );
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log(`i18n-ci-coverage OK — ${batches.length} batches watched by push + pull_request, catalog reproducible`);
