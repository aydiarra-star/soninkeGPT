/* Static i18n coverage — index.html hooks and visible French markup must all
 * resolve through the catalog, and every batch entry must be reachable.
 * Complements tests/i18n-catalog.test.cjs (integrity) and
 * tests/i18n-runtime.test.cjs (rendered leftovers).
 * Run: node tests/i18n-coverage.test.cjs */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
global.window = global.window || {};
require(path.join(ROOT, "i18n-catalog.js"));
const catalog = global.window.SONINKEGPT_I18N_CATALOG;

function entryFor(fullKey) {
  const idx = String(fullKey).indexOf(".");
  if (idx < 1) return null;
  const mod = catalog.modules[String(fullKey).slice(0, idx)];
  return mod ? mod[String(fullKey).slice(idx + 1)] || null : null;
}

const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const normalizeText = (value) => String(value)
  .replace(/&nbsp;/g, " ")
  .replace(/&amp;/g, "&")
  .replace(/&#39;/g, "'")
  .replace(/&quot;/g, '"')
  .replace(/ /g, " ")
  .replace(/ /g, " ")
  .trim();

// The community menu label is intentionally translated through paired
// data-community-fr / data-community-en attributes, not the generic catalog.
// Verify that every French label has a non-empty English counterpart before
// excluding the French value from the generic visible-text scan below.
const communityFrench = new Set(
  [...html.matchAll(/data-community-fr="([^"]+)"/g)].map((match) => normalizeText(match[1]))
);
const communityBilingualLabels = [...html.matchAll(/data-community-fr="([^"]+)"[^>]*data-community-en="([^"]+)"/g)];
const pairedCommunityFrench = new Set(communityBilingualLabels.map(([, french]) => normalizeText(french)));
assert.deepEqual([...communityFrench].filter((label) => !pairedCommunityFrench.has(label)), [],
  "every distinct community FR label must have a paired EN label");
for (const [, french, english] of communityBilingualLabels) {
  assert.ok(normalizeText(french), "community FR label must not be empty");
  assert.ok(normalizeText(english), "community EN label must not be empty");
}

// ── 1. Every data-i18n* hook resolves to a catalog entry ────────────
const hookRe = /data-i18n(?:-placeholder|-aria-label|-title|-fr)?\s*=\s*"([^"]+)"/g;
const hooks = new Set();
let m;
while ((m = hookRe.exec(html))) hooks.add(m[1]);
assert.ok(hooks.size >= 10, `expected at least 10 data-i18n hooks in index.html, got ${hooks.size}`);
for (const key of hooks) {
  assert.ok(entryFor(key), `index.html hook "${key}" has no catalog entry`);
}

// ── 2. Visible French text nodes in index.html are catalogued ───────
const FR_FW = /\b(le|la|les|des|une|dans|pour|avec|vous|votre|cette|ces|nous|est|sont|pas|plus|après|avant|sans|aucun|aucune|rechercher|enregistrer|annuler|supprimer|valider|écouter|fermer|ouvrir|commencer|paramètres|favoris|leçon|niveau|langue|voix|traduction|chargement|nouvelle|discussion|envoyer|micro|exercice|suivant|précédent|retour|tous|toute|cet|aux|au|du|et|pour|dans|avec|qui|que|ne|par|sur)\b/i;
const FR_CHARS = /[àâçéèêëîïôûùüÿœ]/;
const textRe = />([^<>{}\n]+)</g;
const missing = [];
const seen = new Set();
while ((m = textRe.exec(html))) {
  const raw = m[1].replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim();
  if (!raw || raw.length < 4) continue;
  if (seen.has(raw)) continue;
  seen.add(raw);
  if (!(FR_CHARS.test(raw) || FR_FW.test(raw))) continue;
  // Skip Soninke / technical fragments and non-catalogued data prompts.
  if (/^[A-Za-zÀ-ÿ0-9 .,'’()\/-]{1,40}$/.test(raw) && !FR_FW.test(raw)) continue;
  const norm = raw.replace(/ /g, " ").replace(/ /g, " ").trim();
  if (communityFrench.has(norm)) continue;
  const hit = Object.values(catalog.modules).some((entries) =>
    Object.values(entries).some((e) =>
      String(e.fr).replace(/ /g, " ").replace(/ /g, " ").trim() === norm));
  if (!hit) {
    // Pattern-driven labels (counters, composed statuses) are allowed when a
    // catalog pattern matches the rendered text.
    const patternHit = (catalog.patterns || []).some((pt) => {
      try { return new RegExp(pt.re, "u").test(norm); } catch { return false; }
    });
    if (!patternHit) missing.push(raw.slice(0, 120));
  }
}
assert.deepEqual(missing, [], `index.html French text not catalogued (${missing.length}):\n` + missing.map((s) => `  - ${JSON.stringify(s)}`).join("\n"));

// ── 3. Script wiring: catalog loads before the engine ───────────────
const catalogPos = html.indexOf('src="i18n-catalog.js');
const enginePos = html.indexOf('src="ui-language.js');
assert.ok(catalogPos >= 0, "index.html must load i18n-catalog.js");
assert.ok(enginePos >= 0, "index.html must load ui-language.js");
assert.ok(catalogPos < enginePos, "i18n-catalog.js must load before ui-language.js");

// ── 4. Required modules present (mission spec) ──────────────────────
for (const mod of ["common", "navigation", "home", "dictionary", "academy", "anDutu", "exercises", "audio", "settings", "errors", "forms"]) {
  assert.ok(catalog.modules[mod], `module ${mod} missing`);
}

console.log(`i18n-coverage OK — ${hooks.size} HTML hooks resolved, ${seen.size} French text nodes checked, all modules present`);
