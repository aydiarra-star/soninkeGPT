/* i18n runtime suite — boots the real app in jsdom and verifies the mission
 * acceptance criteria:
 *   Test A : French mode shows no English UI leftovers
 *   Test B : English mode shows no French UI leftovers (all modules walked:
 *            home, dictionary, academy + levels, An Dutu, favorites, settings)
 *   Test C : hot switch FR <-> EN without reload (dictionary included)
 *   Test D : language persists across reload and invalid values fall back
 *   Test F : app boots with zero errors (regression guard)
 * Corpus zones (glosses, Soninke forms, grammar quiz options, data labels)
 * are whitelisted by construction: the engine never rewrites them.
 * Run: node tests/i18n-runtime.test.cjs */
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { JSDOM, VirtualConsole, ResourceLoader } = require("jsdom");

const ROOT = path.join(__dirname, "..");
const BASE = "http://localhost:4173/soninkeGPT/";
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");

function mapUrl(url) {
  const clean = String(url).split("?")[0].split("#")[0];
  if (clean.startsWith(BASE)) return path.join(ROOT, decodeURIComponent(clean.slice(BASE.length)));
  if (clean.startsWith("file://")) return decodeURIComponent(clean.replace("file://", ""));
  if (/^https?:\/\/localhost/.test(clean)) {
    const u = new URL(clean);
    return path.join(ROOT, decodeURIComponent(u.pathname.replace(/^\/soninkeGPT/, "")));
  }
  if (/^[a-z]+:/i.test(clean)) return null;
  return path.join(ROOT, clean);
}
class LocalLoader extends ResourceLoader {
  fetch(url) {
    const p = mapUrl(url);
    if (!p || !fs.existsSync(p)) return null;
    return Promise.resolve(fs.readFileSync(p));
  }
}

function boot({ storedLanguage, englishReviewStatus } = {}) {
  const vc = new VirtualConsole();
  const errors = [];
  vc.on("jsdomError", (e) => errors.push("jsdomError: " + (e.stack || e.message)));
  vc.on("error", (...a) => errors.push("console.error: " + a.map(String).join(" ")));
  const dom = new JSDOM(html, {
    url: BASE,
    runScripts: "dangerously",
    resources: new LocalLoader(),
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(window) {
      if (storedLanguage !== undefined) {
        try { window.localStorage.setItem("soninkegpt_response_language", storedLanguage); } catch { /* ignore */ }
      }
      window.fetch = async (input) => {
        const url = typeof input === "string" ? input : (input && input.url) || "";
        const cleanUrl = String(url).split("?")[0].split("#")[0];
        if (englishReviewStatus && cleanUrl.endsWith("data/translation/english-review-status.json")) {
          const payload = JSON.stringify(englishReviewStatus);
          return {
            ok: true, status: 200, url,
            text: async () => payload,
            json: async () => englishReviewStatus,
            headers: { get: () => null },
          };
        }
        const p = mapUrl(url);
        if (!p) throw new Error("blocked: " + url);
        if (!fs.existsSync(p)) {
          return { ok: false, status: 404, url, text: async () => "", json: async () => { throw new Error("404"); }, headers: { get: () => null } };
        }
        const buf = fs.readFileSync(p);
        return {
          ok: true, status: 200, url,
          arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
          text: async () => buf.toString("utf8"),
          json: async () => JSON.parse(buf.toString("utf8")),
          headers: { get: () => null },
        };
      };
      window.HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
      window.HTMLMediaElement.prototype.pause = function () {};
      window.HTMLMediaElement.prototype.load = function () {};
    },
  });
  return { dom, errors };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── Language detectors ──────────────────────────────────────────────
const FR_FW = /\b(le|la|les|des|une|un|du|au|aux|et|est|sont|pour|avec|dans|par|sur|pas|plus|tous|toutes|toute|cette|ces|cet|ceux|qui|que|quoi|comment|pourquoi|quand|votre|vos|nous|vous|aussi|très|encore|mais|donc|car|où|être|ont|leur|leurs|son|sa|ses|mon|ma|mes|ton|ta|tes|cela|celui|aucun|aucune|jamais|toujours|peut|doit|doivent|peuvent|fait|faire|eux|elles|ils|elle|après|avant|sans|vers|entre|chez|déjà|lorsque|puis|ainsi|jusqu|afin|parce|celle|celles|près|dessus|dessous|maintenant|parfois|ici|là|leur)\b/g;
const FR_STRONG = /\b(aucun|aucune|cette|ces|cet|votre|vos|nous|vous|dans|pour|avec|une|des|les|du|au|aux|est|sont|pas|plus|après|avant|sans|entre|lorsque|jusqu|afin|parce|celle|celles|rechercher|annuler|enregistrer|supprimer|valider|fermer|ouvrir|commencer|paramètres|favoris|discussion|envoyer|écouter|parler|micro|voix|langue|niveau|leçon|exercice|traduire|traduction|chargement|aucun|aucune|suivant|précédent|retour|nouvelle|micro)\b/;
const FR_CONTRACTION = /[lndmts]’|\bn’|\bqu’|\bd’|\bf’|\bs’|\bj’|\bm’|\bc’|\bt’/;
const FR_CHARS = /[àâçéèêëîïôûùüÿœ]/;

function looksFrench(t) {
  if (!t) return false;
  if (FR_CONTRACTION.test(t)) return true;
  FR_FW.lastIndex = 0;
  const fw = (t.match(FR_FW) || []).length;
  if (fw >= 2) return true;
  if (fw >= 1 && FR_CHARS.test(t)) return true;
  if (FR_STRONG.test(t)) return true;
  return false;
}

const EN_WORDS = /\b(the|your|this|that|with|from|are|was|were|have|has|had|not|but|all|can|will|would|could|should|listen|add|remove|show|start|stop|close|save|delete|search|settings|lesson|stage|entries|forms|recordings|reference|favorites|beginner|elementary|advanced|mastery|check|next|previous|voice|assistant|language|level|exercise|translate|translation|loading)\b/g;
function looksEnglish(t) {
  if (!t) return false;
  EN_WORDS.lastIndex = 0;
  const hits = (t.match(EN_WORDS) || []).length;
  return hits >= 2;
}

// Zones the engine never rewrites (user content only — corpus, glosses and
// Soninke forms are now cataloged: Soninke is protected by lang="snk").
const WHITELIST = [
  ".message-user .message-content", // messages saisis par l'utilisateur
  "[data-preserve-language]",
  ".an-dutu-draft", // brouillons utilisateur
];

function skipElement(el) {
  if (!el || el.nodeType !== 1) return false;
  for (const sel of WHITELIST) {
    try { if (el.closest(sel)) return true; } catch { /* ignore */ }
  }
  return false;
}

function collectLeftovers(document, detector, root = document.body) {
  const found = [];
  const seen = new Set();
  const skipTags = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"]);
  const walker = document.createTreeWalker(root, 4 /* TEXT_NODE */);
  let node;
  while ((node = walker.nextNode())) {
    const t = (node.data || "").trim();
    if (!t || t.length < 2) continue;
    const el = node.parentElement;
    if (!el) continue;
    let p = el;
    let skip = false;
    while (p && p.nodeType === 1) {
      if (skipTags.has(p.tagName) || p.hasAttribute("data-i18n") || p.hasAttribute("data-preserve-language") || p.closest('[lang="snk"]')) { skip = true; break; }
      p = p.parentElement;
    }
    if (skip) continue;
    if (skipElement(el)) continue;
    if (detector(t)) {
      const k = t.slice(0, 120);
      if (!seen.has(k)) { seen.add(k); found.push({ text: t.slice(0, 200), ctx: describe(el) }); }
    }
  }
  // Attributes rendered by the engine (aria-label, title, placeholder…).
  for (const attr of ["aria-label", "title", "placeholder", "alt"]) {
    for (const el of root.querySelectorAll(`[${attr}]`)) {
      if (el.hasAttribute("data-i18n") || skipElement(el) || (el.closest && el.closest('[lang="snk"]'))) continue;
      const v = (el.getAttribute(attr) || "").trim();
      if (!v || v.length < 3) continue;
      if (v.startsWith("[") ) continue;
      // Aria construites par le moteur avec forme soninké intégrée (Listen to X / Add X to favorites).
      if (/^(Listen to|Add |Remove |Play )/.test(v)) continue;
      if (detector(v)) {
        const k = v.slice(0, 120);
        if (!seen.has(k)) { seen.add(k); found.push({ text: v.slice(0, 200), ctx: describe(el) + ` [${attr}]` }); }
      }
    }
  }
  return found;
}

function describe(el) {
  const parts = [];
  let p = el;
  while (p && p.nodeType === 1 && parts.length < 5) {
    let s = p.tagName.toLowerCase();
    if (p.id) s += "#" + p.id;
    else if (p.className && typeof p.className === "string") s += "." + p.className.split(/\s+/).slice(0, 2).join(".");
    parts.unshift(s);
    p = p.parentElement;
  }
  return parts.join(" > ");
}

function click(window, sel) {
  const el = window.document.querySelector(sel);
  if (el) { el.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true })); return true; }
  return false;
}

async function walkModules(window) {
  const { document } = window;
  const steps = [
    ["#dictionary-btn", async () => {
      for (const dir of ["recent", "all", "snk", "fr", "audio"]) {
        const btn = document.querySelector(`.dict-filter[data-dir="${dir}"]`);
        if (btn) btn.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
        await sleep(350);
        const dictionaryRoot = document.querySelector("#dict-results");
        const leftovers = collectLeftovers(document, looksFrench, dictionaryRoot || document.body);
        assert.deepEqual(leftovers, [], `French leftovers in dictionary view "${dir}" (${leftovers.length}):\\n` + leftovers.map((f) => `  - ${JSON.stringify(f.text)} || ${f.ctx}`).join("\\n"));
      }
      const more = document.querySelector(".dict-audio-more");
      if (more) more.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
      await sleep(300);
    }],
    ["#academy-btn", async () => {
      for (const lvl of ["elementaire", "intermediaire", "avance", "maitrise", "debutant"]) {
        const b = document.querySelector(`.academy-level[data-academy-level="${lvl}"]`);
        if (b) b.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
        await sleep(300);
      }
      const lesson = document.querySelector("[data-curriculum-lesson]");
      if (lesson) lesson.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
      await sleep(400);
      const next = document.getElementById("academy-next");
      if (next) next.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
      await sleep(300);
    }],
    ["#an-dutu-btn", async () => {
      for (const cat of ["memoire", "culture", "aujourdhui", "histoire"]) {
        const b = document.querySelector(`.an-dutu-category[data-an-dutu-category="${cat}"]`);
        if (b) b.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
        await sleep(300);
      }
    }],
    ["#favorites-btn", async () => { await sleep(300); }],
    ["#settings-btn", async () => { await sleep(300); }],
    ["#sidebar-voice-btn", async () => { await sleep(300); }],
  ];
  for (const [sel, action] of steps) {
    click(window, sel);
    await sleep(600);
    await action();
  }
}

(async () => {
  // ── Boot (Test F) ────────────────────────────────────────────────
  const reviewFixture = { entries: {} };
  const { dom, errors } = boot({ englishReviewStatus: reviewFixture });
  const { window } = dom;
  const { document } = window;
  await sleep(7000);
  assert.equal(errors.length, 0, `boot must be error-free, got: ${errors.slice(0, 3).join(" | ")}`);

  const i18n = window.SoninkeI18n;
  assert.ok(i18n, "window.SoninkeI18n must exist");
  assert.ok(i18n.keyCount >= 1200, `expected >= 1200 catalog keys, got ${i18n.keyCount}`);
  assert.equal(typeof i18n.setLanguage, "function");
  assert.equal(typeof i18n.t, "function");

  // ── Test D part 1 : default boot is French ───────────────────────
  assert.equal(i18n.getLanguage(), "fr");
  assert.equal(document.documentElement.lang, "fr");

  // ── Test B : English mode, all modules ───────────────────────────
  i18n.setLanguage("en");
  await sleep(500);
  assert.equal(document.documentElement.lang, "en");
  assert.equal(window.localStorage.getItem("soninkegpt_response_language"), "en");
  const select = document.getElementById("response-language");
  if (select) assert.equal(select.value, "en", "language select must follow the switch");

  await walkModules(window);
  await sleep(700);
  const frLeft = collectLeftovers(document, looksFrench);
  assert.deepEqual(
    frLeft, [],
    `French leftovers in EN mode (${frLeft.length}):\n` +
    frLeft.map((f) => `  - ${JSON.stringify(f.text)} || ${f.ctx}`).join("\n")
  );

  // ── Test C : hot switch EN -> FR -> EN (dictionary open) ─────────
  click(window, "#dictionary-btn");
  await sleep(600);
  const allFilter = document.querySelector('.dict-filter[data-dir="all"]');
  if (allFilter) allFilter.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
  const dictSearch = document.getElementById("dict-search");
  if (dictSearch) {
    dictSearch.value = "sire";
    dictSearch.dispatchEvent(new window.Event("input", { bubbles: true }));
    await sleep(400);
    const englishCard = document.getElementById("dict-results").textContent;
    assert.match(englishCard, /English translation awaiting human verification/, "unreviewed CSV English must not be presented as validated");
    assert.doesNotMatch(englishCard, /\\bgood\\b/, "unreviewed English value must stay hidden");
    assert.equal(window.buildEnglishLocalFallback("good"), "", "lexical approval alone must not expose an unreviewed English gloss");

    reviewFixture.entries["SNK-LEX-0826"] = {
      status: "verified",
      review_method: "human",
      reviewer: "test-human-reviewer",
      reviewed_at: "2026-12-25",
      soninke: "sire",
      french: "bon",
      variants: "",
      english: "good",
    };
    // The app parses the fetched JSON into its own runtime state; update that
    // state explicitly rather than mutating the test's pre-serialization object.
    window.eval("state.englishReviewStatus.entries['SNK-LEX-0826'] = " +
      JSON.stringify(reviewFixture.entries["SNK-LEX-0826"]));
    dictSearch.dispatchEvent(new window.Event("input", { bubbles: true }));
    await sleep(400);
    const verifiedCard = document.getElementById("dict-results").textContent;
    assert.match(verifiedCard, /\\bgood\\b/, "exact human-reviewed English gloss must display");
    assert.match(window.buildEnglishLocalFallback("good"), /sire.*good/, "English fallback must use the exact human-reviewed registry entry");
  }
  i18n.setLanguage("fr");
  await sleep(400);
  assert.equal(document.documentElement.lang, "fr");
  assert.equal(window.localStorage.getItem("soninkegpt_response_language"), "fr");
  if (dictSearch) assert.match(document.getElementById("dict-results").textContent, /bon/, "French dictionary translation must remain intact");
  const frStep = collectLeftovers(document, looksEnglish);
  assert.deepEqual(
    frStep, [],
    `English leftovers in FR mode (${frStep.length}):\n` +
    frStep.map((f) => `  - ${JSON.stringify(f.text)} || ${f.ctx}`).join("\n")
  );
  // data-i18n hooks must show their French value again
  for (const el of document.querySelectorAll("[data-i18n]")) {
    const key = el.getAttribute("data-i18n");
    const entry = findEntry(window, key);
    if (!entry || entry.fr === entry.en) continue;
    const shown = (el.textContent || "").trim();
    if (el.tagName === "SELECT") continue;
    assert.notEqual(shown, entry.en, `data-i18n ${key} still shows English in FR mode: ${shown.slice(0, 60)}`);
  }

  i18n.setLanguage("en");
  await sleep(400);
  assert.equal(document.documentElement.lang, "en");
  const enAgain = collectLeftovers(document, looksFrench);
  assert.deepEqual(enAgain, [], `French leftovers after hot re-switch: ${enAgain.length}`);

  // ── Test D part 2 : persistence across reload ────────────────────
  const stored = window.localStorage.getItem("soninkegpt_response_language");
  assert.equal(stored, "en");
  dom.window.close();

  const reload = boot({ storedLanguage: stored });
  await sleep(7000);
  assert.equal(reload.errors.length, 0, `reload boot must be error-free: ${reload.errors.slice(0, 2).join(" | ")}`);
  assert.equal(reload.dom.window.SoninkeI18n.getLanguage(), "en", "language must persist across reload");
  assert.equal(reload.dom.window.document.documentElement.lang, "en");
  reload.dom.window.close();

  // Invalid stored value falls back to French.
  const invalid = boot({ storedLanguage: "de" });
  await sleep(7000);
  assert.equal(invalid.dom.window.SoninkeI18n.getLanguage(), "fr", "invalid stored language must fall back to fr");
  assert.equal(invalid.errors.length, 0);
  invalid.dom.window.close();

  console.log(`i18n-runtime OK — ${i18n.keyCount} keys, hot switch + persistence verified, 0 leftovers both ways`);
  process.exit(0);
})().catch((error) => {
  console.error("i18n-runtime FAILED:");
  console.error(error && error.message ? error.message : error);
  process.exit(1);
});

function findEntry(window, key) {
  const catalog = window.SONINKEGPT_I18N_CATALOG;
  if (!catalog || !key.includes(".")) return null;
  const idx = key.indexOf(".");
  const mod = key.slice(0, idx);
  const rest = key.slice(idx + 1);
  const entries = catalog.modules[mod];
  return entries ? entries[rest] || null : null;
}
