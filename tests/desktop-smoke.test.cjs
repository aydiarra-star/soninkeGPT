// Desktop (1440×900) bilingual verification: the shell must speak English, the
// dictionary must show generated drafts labelled as such, the choice must survive
// a reload, and French must come back whole.
const playwright = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const BROWSER = process.env.PW_BROWSER === "webkit" ? "webkit" : "chromium";
const BASE = process.env.SMOKE_BASE_URL || "http://127.0.0.1:4173";

function draftWords() {
  const file = path.join(__dirname, "..", "data", "translation", "english-machine-drafts.json");
  const document = JSON.parse(fs.readFileSync(file, "utf8"));
  const words = [];
  for (const entry of Object.values(document.entries || {})) {
    const soninke = String(entry.soninke || "").trim();
    if (!/^[a-zñŋ-]{2,12}$/i.test(soninke) || words.includes(soninke)) continue;
    words.push(soninke);
    if (words.length >= 15) break;
  }
  assert.ok(words.length >= 5, "des brouillons doivent exister pour tester le dictionnaire anglais");
  return words;
}

async function attempt(action, timeout = 30000, interval = 400) {
  const deadline = Date.now() + timeout;
  let last;
  while (Date.now() < deadline) {
    try {
      const value = await action();
      if (value !== false) return value;
    } catch (error) {
      last = error;
    }
    await new Promise(resolve => setTimeout(resolve, interval));
  }
  throw last || new Error("condition non atteinte dans le délai imparti");
}

async function setLanguage(page, code) {
  await attempt(async () => {
    await page.evaluate(lang => {
      const select = document.getElementById("response-language");
      if (!select) return;
      select.value = lang;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }, code);
    return (await page.evaluate(() => document.documentElement.lang)) === code;
  }, 30000);
}

async function openDictionary(page) {
  await attempt(async () => {
    const visible = await page.evaluate(
      () => !!document.querySelector("#dictionary-modal.visible"));
    if (visible) return true;
    await page.click("#dictionary-btn", { timeout: 5000 }).catch(() => {});
    return page.evaluate(() => !!document.querySelector("#dictionary-modal.visible"));
  }, 30000);
}

(async () => {
  console.log(`desktop-smoke: launching ${BROWSER}`);
  const browser = await playwright[BROWSER].launch({
    headless: true,
    ...(BROWSER === "chromium" && process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {}),
  });
  let failed = false;
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      serviceWorkers: "block",
    });
    const page = await context.newPage();
    page.setDefaultTimeout(30000);

    await page.goto(`${BASE}/index.html`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#dictionary-btn", { timeout: 30000 });

    // ── 1. English shell on a desktop viewport ────────────────────────────
    await setLanguage(page, "en");
    const labels = await page.evaluate(() => {
      const read = id => {
        const node = document.getElementById(id);
        return node ? (node.innerText || "").trim() : "";
      };
      return {
        academy: read("academy-btn"),
        dictionary: read("dictionary-btn"),
        menu: read("menu-btn"),
      };
    });
    assert.match(labels.academy, /academy/i, `le bouton Académie doit être en anglais: ${labels.academy}`);
    assert.doesNotMatch(labels.dictionary + labels.menu + labels.academy, /académie|dictionnaire|paramètres/i,
      `aucun libellé français ne doit subsister en mode anglais: ${JSON.stringify(labels)}`);
    console.log("desktop-smoke: English shell OK");

    // ── 2. The dictionary exposes generated drafts, never as human work ───
    await openDictionary(page);
    await attempt(async () => page.evaluate(() => {
      const input = document.getElementById("dict-search");
      return !!input && !input.disabled;
    }), 30000);

    let found = null;
    for (const word of draftWords()) {
      await page.evaluate(value => {
        const input = document.getElementById("dict-search");
        input.value = value;
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }, word);
      await page.waitForTimeout(400);
      const cards = await page.evaluate(
        () => Array.from(document.querySelectorAll("#dict-results .dict-card")).map(node => node.textContent || ""));
      const hit = cards.find(text => /machine translation|pending human review/i.test(text));
      if (hit) { found = { word, text: hit, cards }; break; }
    }
    assert.ok(found, "au moins une carte du dictionnaire doit afficher un brouillon machine étiqueté");
    assert.ok(!found.cards.some(text => /human-verified/i.test(text)),
      "aucune carte anglaise ne doit être présentée comme vérifiée par un humain");
    console.log(`desktop-smoke: machine draft labelled for "${found.word}"`);

    // ── 3. The choice survives a reload ──────────────────────────────────
    await page.reload({ waitUntil: "domcontentloaded" });
    await attempt(async () => (await page.evaluate(() => document.documentElement.lang)) === "en", 30000);
    const academyAfterReload = await attempt(async () => {
      const text = await page.evaluate(() => {
        const node = document.getElementById("academy-btn");
        return node ? (node.innerText || "").trim() : "";
      });
      return /academy/i.test(text) ? text : false;
    }, 20000);
    assert.match(academyAfterReload, /academy/i,
      `l'anglais doit persister après actualisation, obtenu: ${academyAfterReload}`);
    console.log("desktop-smoke: English persisted after reload");

    // ── 4. Full return to French ─────────────────────────────────────────
    await setLanguage(page, "fr");
    const academyFr = await attempt(async () => {
      const text = await page.evaluate(() => {
        const node = document.getElementById("academy-btn");
        return node ? (node.innerText || "").trim() : "";
      });
      return /académie/i.test(text) ? text : false;
    }, 20000);
    assert.match(academyFr, /académie/i, `le français doit revenir intégralement, obtenu: ${academyFr}`);
    await openDictionary(page);
    await page.evaluate(() => {
      const input = document.getElementById("dict-search");
      input.value = "";
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await page.waitForTimeout(400);
    const frCards = await page.evaluate(
      () => Array.from(document.querySelectorAll("#dict-results .dict-card")).map(node => node.textContent || ""));
    assert.ok(!frCards.some(text => /pending human review|machine translation/i.test(text)),
      "en mode français, le dictionnaire ne doit pas afficher de statut anglais");
    console.log("desktop-smoke: French restored");

    console.log(`Desktop smoke passed on ${BROWSER}: English shell, labelled drafts, persistence, French restore.`);
  } catch (error) {
    failed = true;
    const detail = String((error && error.message) || error).replace(/[\r\n]+/g, " ").slice(0, 800);
    console.log(`::error title=desktop-smoke (${BROWSER})::${detail}`);
    console.error(`desktop-smoke failed on ${BROWSER}:`, error && error.message);
    try { console.error("desktop-smoke diagnostics:", JSON.stringify(error && error.stack || "").slice(0, 1500)); } catch {}
    throw error;
  } finally {
    await Promise.race([browser.close(), new Promise(resolve => setTimeout(resolve, 5000))]);
    if (failed) process.exitCode = 1;
  }
})().catch(() => process.exit(1));
