/* i18n catalog integrity — every key carries both languages, no dead or
 * duplicate entries, patterns compile, batches stay in sync with the
 * generated catalog. Run: node tests/i18n-catalog.test.cjs */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");

// Load the generated catalog (plain script assigning to window.*).
global.window = global.window || {};
require(path.join(ROOT, "i18n-catalog.js"));
const catalog = global.window.SONINKEGPT_I18N_CATALOG;
assert.ok(catalog, "window.SONINKEGPT_I18N_CATALOG must be defined");
assert.ok(catalog.modules, "catalog.modules must be defined");

const REQUIRED_MODULES = [
  "common", "navigation", "home", "dictionary", "academy", "anDutu",
  "exercises", "audio", "settings", "errors", "forms",
];

let keyCount = 0;
const frSeen = new Map(); // normalized FR -> full key
const enSeen = new Map();

for (const moduleName of Object.keys(catalog.modules)) {
  const entries = catalog.modules[moduleName];
  assert.ok(entries && typeof entries === "object", `module ${moduleName} must be an object`);
  for (const [key, entry] of Object.entries(entries)) {
    keyCount += 1;
    const fullKey = `${moduleName}.${key}`;
    assert.ok(/^[A-Za-z0-9_.]+$/.test(key), `key "${fullKey}" must be a plain identifier`);
    assert.equal(typeof entry, "object", `${fullKey} must be an object`);
    assert.equal(typeof entry.fr, "string", `${fullKey}.fr must be a string`);
    assert.equal(typeof entry.en, "string", `${fullKey}.en must be a string`);
    assert.ok(entry.fr.trim().length > 0, `${fullKey}.fr must not be empty`);
    assert.ok(entry.en.trim().length > 0, `${fullKey}.en must not be empty`);

    const frNorm = entry.fr.replace(/\u00A0/g, " ").replace(/\u202F/g, " ").trim();
    const enNorm = entry.en.replace(/\u00A0/g, " ").replace(/\u202F/g, " ").trim();
    if (frSeen.has(frNorm)) {
      // Same French string in two modules is tolerated only when the English
      // value is identical (the runtime index keeps the first occurrence, so
      // a divergence would make lookups ambiguous).
      const other = frSeen.get(frNorm);
      assert.equal(
        other.enNorm, enNorm,
        `FR "${frNorm.slice(0, 60)}" maps to different EN values: ${other.fullKey} vs ${fullKey}`
      );
    } else {
      frSeen.set(frNorm, { fullKey, enNorm });
    }
    if (enSeen.has(enNorm)) {
      // Duplicate EN is tolerated only when the FR differs legitimately
      // (synonyms), so record but do not fail — flag heavy collisions.
      const other = enSeen.get(enNorm);
      assert.ok(other.split("|").length < 5, `EN "${enNorm.slice(0, 60)}" shared by too many keys`);
      enSeen.set(enNorm, other + "|" + fullKey);
    } else {
      enSeen.set(enNorm, fullKey);
    }
  }
}

for (const moduleName of REQUIRED_MODULES) {
  assert.ok(catalog.modules[moduleName], `required module "${moduleName}" is missing`);
}

assert.ok(keyCount >= 1200, `expected at least 1200 keys, got ${keyCount}`);

// ── Patterns ────────────────────────────────────────────────────────
const patterns = catalog.patterns || [];
assert.ok(Array.isArray(patterns), "catalog.patterns must be an array");
assert.ok(patterns.length >= 80, `expected at least 80 patterns, got ${patterns.length}`);
for (const pattern of patterns) {
  assert.equal(typeof pattern.re, "string", "pattern.re must be a string");
  assert.equal(typeof pattern.en, "string", "pattern.en must be a string");
  assert.ok(pattern.en.trim().length > 0, `pattern.en empty for ${pattern.re}`);
  let re;
  assert.doesNotThrow(() => { re = new RegExp(pattern.re, "u"); }, `pattern must compile: ${pattern.re}`);
  // Replacement must not reference more capture groups than the regex has.
  const groups = (pattern.re.match(/\\\)|\((?!\?)/g) || []).length; // rough upper bound
  const namedOrPlain = countCaptures(pattern.re);
  const refs = [...pattern.en.matchAll(/\$(\d+)/g)].map((m) => Number(m[1]));
  for (const ref of refs) {
    assert.ok(ref <= namedOrPlain, `pattern "${pattern.re}" replacement uses $${ref} but has ${namedOrPlain} captures`);
  }
  // Every pattern must be able to match at least its own FR skeleton:
  // ensure it is anchored (starts with ^) so it cannot rewrite arbitrary text.
  assert.ok(pattern.re.startsWith("^") && pattern.re.endsWith("$"), `pattern must be fully anchored: ${pattern.re}`);
}

function countCaptures(re) {
  let count = 0;
  let escaped = false;
  let inClass = false;
  for (let i = 0; i < re.length; i += 1) {
    const ch = re[i];
    if (escaped) { escaped = false; continue; }
    if (ch === "\\") { escaped = true; continue; }
    if (ch === "[") { inClass = true; continue; }
    if (ch === "]") { inClass = false; continue; }
    if (ch === "(" && !inClass) {
      if (re[i + 1] === "?") continue; // non-capturing or lookahead
      count += 1;
    }
  }
  return count;
}

// ── Batches stay in sync with the generated catalog ────────────────
const batchDir = path.join(ROOT, "i18n-batches");
const batchFiles = fs.existsSync(batchDir) ? fs.readdirSync(batchDir).filter((f) => f.endsWith(".json")).sort() : [];
assert.ok(batchFiles.length >= 8, `expected at least 8 batch files, got ${batchFiles.length}`);

let batchEntries = 0;
for (const file of batchFiles) {
  const batch = JSON.parse(fs.readFileSync(path.join(batchDir, file), "utf8"));
  for (const [moduleName, entries] of Object.entries(batch.modules || {})) {
    assert.ok(catalog.modules[moduleName], `${file}: module "${moduleName}" missing from catalog`);
    for (const [key, value] of Object.entries(entries)) {
      batchEntries += 1;
      // Two accepted batch shapes: { "FR text": "EN text" } and { key: [fr, en] }.
      const fr = Array.isArray(value) ? value[0] : key;
      const frNorm = String(fr).replace(/\u00A0/g, " ").replace(/\u202F/g, " ").trim();
      assert.ok(frSeen.has(frNorm), `${file}: FR string not present in catalog: "${frNorm.slice(0, 80)}"`);
    }
  }
  for (const pattern of batch.patterns || []) {
    assert.ok(
      patterns.some((p) => p.re === pattern.re),
      `${file}: pattern missing from catalog: ${pattern.re}`
    );
  }
}
assert.ok(batchEntries >= 800, `expected at least 800 batch entries, got ${batchEntries}`);

console.log(`i18n-catalog OK — ${keyCount} keys, ${patterns.length} patterns, ${batchFiles.length} batches (${batchEntries} entries)`);
