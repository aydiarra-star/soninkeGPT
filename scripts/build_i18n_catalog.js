#!/usr/bin/env node
/* Build i18n-catalog.js from the canonical catalog plus additive batch files.
 *
 * Batch files live in i18n-batches/*.json and follow this shape:
 *   {
 *     "modules": {
 *       "academy": {
 *         "my.key": ["Texte français", "English text"],   // explicit key
 *         "Other French text": "English text"             // slug key derived from English
 *       }
 *     },
 *     "patterns": [ { "re": "^…$", "en": "…$1…" } ]
 *   }
 *
 * Rules: the existing catalog wins on conflicts (reported), every entry keeps
 * both languages, keys are sorted for a deterministic diff.
 */
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const CATALOG_PATH = path.join(ROOT, "i18n-catalog.js");
const BATCH_DIR = path.join(ROOT, "i18n-batches");
const MODULE_ORDER = ["common", "navigation", "home", "dictionary", "academy", "anDutu", "exercises", "audio", "settings", "errors", "forms"];

function slug(value) {
  return String(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60)
    .replace(/_+$/, "");
}

function loadCatalog() {
  const source = fs.readFileSync(CATALOG_PATH, "utf8");
  const sandbox = { window: {} };
  // eslint-disable-next-line no-new-func
  new Function("window", source)(sandbox.window);
  const catalog = sandbox.window.SONINKEGPT_I18N_CATALOG;
  if (!catalog || typeof catalog !== "object") throw new Error("i18n-catalog.js: invalid catalog");
  return catalog;
}

function loadBatches() {
  if (!fs.existsSync(BATCH_DIR)) return [];
  return fs
    .readdirSync(BATCH_DIR)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => ({ name, data: JSON.parse(fs.readFileSync(path.join(BATCH_DIR, name), "utf8")) }));
}

function main() {
  const catalog = loadCatalog();
  const modules = catalog.modules || {};
  const patterns = Array.isArray(catalog.patterns) ? catalog.patterns.slice() : [];
  const batches = loadBatches();
  let added = 0;
  const conflicts = [];
  const missing = [];

  // Index existing French strings to detect conflicts.
  const frOwner = new Map();
  for (const [moduleName, entries] of Object.entries(modules)) {
    for (const [key, entry] of Object.entries(entries)) {
      if (entry && typeof entry.fr === "string" && !frOwner.has(entry.fr)) {
        frOwner.set(entry.fr, { module: moduleName, key, en: entry.en });
      }
    }
  }

  for (const { name, data } of batches) {
    const batchModules = data.modules || {};
    for (const [moduleName, entries] of Object.entries(batchModules)) {
      if (!modules[moduleName]) modules[moduleName] = {};
      const target = modules[moduleName];
      for (const [rawKey, value] of Object.entries(entries)) {
        let key = rawKey;
        let fr;
        let en;
        if (Array.isArray(value)) {
          [fr, en] = value;
        } else if (value && typeof value === "object") {
          fr = value.fr;
          en = value.en;
        } else if (typeof value === "string") {
          // "French source": "English" — key derived from the English text.
          fr = rawKey;
          en = value;
          key = slug(en);
        }
        if (typeof fr !== "string" || typeof en !== "string" || !fr.trim() || !en.trim()) {
          missing.push(`${name} -> ${moduleName}.${rawKey}`);
          continue;
        }
        const owner = frOwner.get(fr);
        if (owner) {
          if (owner.en !== en && owner.module !== moduleName) {
            conflicts.push(`${name}: ${JSON.stringify(fr)} already mapped by ${owner.module}.${owner.key}`);
          }
          continue; // déjà couvert
        }
        let finalKey = key;
        let suffix = 2;
        while (target[finalKey]) {
          finalKey = `${key}_${suffix}`;
          suffix += 1;
        }
        target[finalKey] = { fr, en };
        frOwner.set(fr, { module: moduleName, key: finalKey, en });
        added += 1;
      }
    }
    if (Array.isArray(data.patterns)) {
      for (const pattern of data.patterns) {
        if (!pattern || typeof pattern.re !== "string" || typeof pattern.en !== "string") {
          missing.push(`${name} -> pattern`);
          continue;
        }
        if (!patterns.some((existing) => existing.re === pattern.re)) patterns.push(pattern);
      }
    }
  }

  // Canonical output.
  const orderedModules = [...MODULE_ORDER, ...Object.keys(modules).filter((m) => !MODULE_ORDER.includes(m)).sort()];
  let out = `/* SoninkeGPT translation catalog — référentiel unique de traductions.
 *
 * GENERATED FILE — edit i18n-batches/*.json then run: node scripts/build_i18n_catalog.js
 *
 * Organized by modules. Every key carries both languages:
 *   fr : texte français (source de l'interface)
 *   en : traduction anglaise validée
 *
 * Règles :
 *   - Aucune clé sans traduction française ou anglaise.
 *   - Les données du corpus (gloses, formes soninkées, enregistrements) ne
 *     figurent pas ici : elles ne sont jamais réécrites par la langue UI.
 *   - "patterns" couvre les libellés dynamiques (nombres ou variables) ;
 *     les captures $1, $2… sont réinjectées telles quelles.
 *
 * Contrôle automatisé : tests/i18n-catalog.test.cjs
 */
window.SONINKEGPT_I18N_CATALOG = {
  modules: {
`;
  const counts = {};
  for (const moduleName of orderedModules) {
    const entries = modules[moduleName];
    if (!entries || !Object.keys(entries).length) continue;
    const keys = Object.keys(entries).sort();
    counts[moduleName] = keys.length;
    out += `    ${moduleName}: {\n`;
    for (const key of keys) {
      const entry = entries[key];
      out += `      ${JSON.stringify(key)}: { fr: ${JSON.stringify(entry.fr)}, en: ${JSON.stringify(entry.en)} },\n`;
    }
    out += `    },\n`;
  }
  out += "  },\n  patterns: [\n";
  for (const pattern of patterns) {
    out += `    { re: ${JSON.stringify(pattern.re)}, en: ${JSON.stringify(pattern.en)} },\n`;
  }
  out += "  ],\n};\n";
  fs.writeFileSync(CATALOG_PATH, out);

  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  console.log(`i18n-catalog.js rebuilt: ${total} keys (${added} added), ${patterns.length} patterns`);
  if (missing.length) {
    console.log(`WARN invalid entries (${missing.length}):`);
    missing.forEach((entry) => console.log("  -", entry));
  }
  if (conflicts.length) {
    console.log(`WARN conflicts (${conflicts.length}):`);
    conflicts.forEach((entry) => console.log("  -", entry));
  }
}

main();
