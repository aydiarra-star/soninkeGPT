/* UI language engine unit tests — fixture-based (no full app boot).
 * Covers: catalog application FR<->EN, hot switch without reload, persistence,
 * invalid stored values, attributes, patterns, corpus preservation, subscriber
 * broadcast and native-dialog translation (tr). Run: node tests/ui-language.test.cjs */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");

const ROOT = path.join(__dirname, "..");
const catalogSource = fs.readFileSync(path.join(ROOT, "i18n-catalog.js"), "utf8");
const engineSource = fs.readFileSync(path.join(ROOT, "ui-language.js"), "utf8");

// Resolve real catalog entries to build the fixture.
global.window = global.window || {};
require(path.join(ROOT, "i18n-catalog.js"));
const catalog = global.window.SONINKEGPT_I18N_CATALOG;

function findEntry(predicate) {
  for (const [moduleName, entries] of Object.entries(catalog.modules)) {
    for (const [key, entry] of Object.entries(entries)) {
      if (predicate(entry, moduleName, key)) return { fullKey: `${moduleName}.${key}`, entry };
    }
  }
  return null;
}

const sample = findEntry((e) => e.fr !== e.en && e.fr.length > 10 && e.fr.length < 80 && !e.fr.includes("{"));
assert.ok(sample, "need a plain FR/EN catalog entry for the fixture");
const placeholderSample = findEntry((e) => e.fr !== e.en && e.fr.includes("…"));
const patternSample = (catalog.patterns || []).find((p) => {
  try { return new RegExp(p.re, "u").test("42 entrées"); } catch { return false; }
}) || (catalog.patterns || [])[0];
assert.ok(patternSample, "need at least one pattern for the fixture");
const corpusLine = "forme fournie par le référent linguistique : glose du corpus";

function buildDom(storedLanguage) {
  const html = `<!DOCTYPE html><html lang="fr"><head><title>Fixture</title></head><body>
    <h1 id="keyed" data-i18n="${sample.fullKey}"></h1>
    <input id="field" placeholder="REPLACE_PLACEHOLDER" data-i18n-placeholder="${placeholderSample ? placeholderSample.fullKey : sample.fullKey}">
    <button id="btn" aria-label="REPLACE_ARIA" data-i18n-aria-label="${sample.fullKey}"></button>
    <p id="plain">${sample.entry.fr}</p>
    <p id="pattern">42 entrées</p>
    <p id="corpus">${corpusLine}</p>
    <select id="response-language"><option value="fr">Français</option><option value="en">English</option></select>
  </body></html>`;
  const dom = new JSDOM(html, { url: "http://localhost/", runScripts: "outside-only", pretendToBeVisual: true });
  if (storedLanguage !== undefined) dom.window.localStorage.setItem("soninkegpt_response_language", storedLanguage);
  dom.window.eval(catalogSource);
  dom.window.eval(engineSource);
  return dom;
}

const text = (dom, id) => dom.window.document.getElementById(id).textContent.trim();

(async () => {
  // ── Startup defaults to French ───────────────────────────────────
  const fr = buildDom();
  assert.equal(fr.window.SoninkeI18n.getLanguage(), "fr");
  assert.equal(fr.window.document.documentElement.lang, "fr");
  assert.equal(text(fr, "keyed"), sample.entry.fr);
  assert.equal(text(fr, "plain"), sample.entry.fr, "FR mode must keep the French source");
  assert.equal(text(fr, "pattern"), "42 entrées", "FR mode must keep French pattern text");
  assert.equal(text(fr, "corpus"), corpusLine, "corpus text must never be rewritten");
  assert.ok(fr.window.SoninkeI18n.keyCount >= 1200);

  // ── Startup honours a stored EN preference ───────────────────────
  const en = buildDom("en");
  assert.equal(en.window.SoninkeI18n.getLanguage(), "en");
  assert.equal(en.window.document.documentElement.lang, "en");
  assert.equal(text(en, "keyed"), sample.entry.en);
  assert.equal(text(en, "plain"), sample.entry.en, "EN mode must rewrite plain catalog text nodes");
  const patternExpected = "42 entrées".replace(new RegExp(patternSample.re, "u"), patternSample.en);
  assert.equal(text(en, "pattern"), patternExpected, "pattern-driven labels must be rewritten in EN mode");
  assert.equal(text(en, "corpus"), corpusLine, "corpus text must survive EN mode");
  assert.equal(en.window.document.getElementById("response-language").value, "en");

  // ── Hot switch EN -> FR restores the exact French source ─────────
  en.window.SoninkeI18n.setLanguage("fr");
  assert.equal(en.window.document.documentElement.lang, "fr");
  assert.equal(text(en, "keyed"), sample.entry.fr);
  assert.equal(text(en, "plain"), sample.entry.fr, "FR restore must bring back the original French");
  assert.equal(en.window.localStorage.getItem("soninkegpt_response_language"), "fr");
  assert.equal(en.window.document.getElementById("response-language").value, "fr");

  // ── Hot switch FR -> EN, subscribers are notified ────────────────
  let notified = null;
  const unsubscribe = en.window.SoninkeI18n.subscribe((lang) => { notified = lang; });
  en.window.SoninkeI18n.setLanguage("en");
  assert.equal(notified, "en", "subscriber must be notified of the change");
  assert.equal(text(en, "plain"), sample.entry.en);
  assert.equal(text(en, "corpus"), corpusLine);
  unsubscribe();

  // Silent switch does not notify.
  notified = null;
  en.window.SoninkeI18n.setLanguage("fr", { silent: true });
  assert.equal(notified, null, "silent switches must not notify subscribers");

  // ── Key API ──────────────────────────────────────────────────────
  assert.equal(en.window.SoninkeI18n.t(sample.fullKey, undefined) !== undefined, true);
  assert.equal(en.window.SoninkeI18n.t(sample.fullKey), sample.entry.fr, "t() returns French in FR mode");
  en.window.SoninkeI18n.setLanguage("en");
  assert.equal(en.window.SoninkeI18n.t(sample.fullKey), sample.entry.en, "t() returns English in EN mode");
  assert.equal(en.window.SoninkeI18n.t("does.not_exist"), "", "missing keys must never leak a technical key");
  assert.ok(en.window.SoninkeI18n.hasKey(sample.fullKey));
  assert.equal(en.window.SoninkeI18n.hasKey("nope.nope"), false);

  // ── tr() for native dialogs ──────────────────────────────────────
  assert.equal(en.window.SoninkeI18n.tr(sample.entry.fr), sample.entry.en, "tr() translates FR -> EN in EN mode");
  assert.equal(en.window.SoninkeI18n.tr("Texte hors catalogue xyzzy"), "Texte hors catalogue xyzzy", "tr() leaves unknown text untouched");
  en.window.SoninkeI18n.setLanguage("fr");
  assert.equal(en.window.SoninkeI18n.tr(sample.entry.fr), sample.entry.fr, "tr() is a no-op in FR mode");

  // ── Invalid stored value falls back to French ────────────────────
  const bad = buildDom("de");
  assert.equal(bad.window.SoninkeI18n.getLanguage(), "fr");
  assert.equal(bad.window.document.documentElement.lang, "fr");
  bad.window.close();

  // ── Dynamic nodes are translated on insertion (mutation observer) ─
  const dyn = buildDom("en");
  const p = dyn.window.document.createElement("p");
  p.textContent = sample.entry.fr;
  dyn.window.document.body.appendChild(p);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(p.textContent.trim(), sample.entry.en, "newly inserted catalog nodes must be translated immediately");

  // ── Attributes: placeholder / aria-label hooks ───────────────────
  const field = dyn.window.document.getElementById("field");
  const btn = dyn.window.document.getElementById("btn");
  if (placeholderSample) assert.equal(field.getAttribute("placeholder"), placeholderSample.entry.en);
  assert.equal(btn.getAttribute("aria-label"), sample.entry.en);

  console.log(`ui-language OK — sample "${sample.fullKey}", ${dyn.window.SoninkeI18n.keyCount} keys, hot switch + persistence + tr() verified`);
  process.exit(0);
})().catch((error) => {
  console.error("ui-language FAILED:");
  console.error(error && error.stack ? error.stack : error);
  process.exit(1);
});
