// Desktop (1440×900) bilingual verification: the whole shell must speak English,
// the dictionary must show generated drafts labelled as such, and the choice must
// survive a reload before coming back to French.
const playwright = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const BROWSER = process.env.PW_BROWSER === "webkit" ? "webkit" : "chromium";
const BASE = process.env.SMOKE_BASE_URL || "http://127.0.0.1:4173";

const FRENCH_RESIDUE = [
  /Paramètres/, /Académie/, /Rechercher/, /Dictionnaire/, /Favoris/,
  /Poser une question/, /Envoyer/, /Fermer/, /Langue/,
];

function draftWords() {
  const file = path.join(__dirname, "..", "data", "translation", "english-machine-drafts.json");
  const document = JSON.parse(fs.readFileSync(file, "utf8"));
  const words = [];
  for (const entry of Object.values(document.entries || {})) {
    const soninke = String(entry.soninke || "").trim();
    if (!/^[a-zñŋ-]{2,12}$/i.test(soninke)) continue;
    if (words.includes(soninke)) continue;
    words.push(soninke);
    if (words.length >= 12) break;
  }
  assert.ok(words.length >= 5, "des brouillons doivent exister pour tester le dictionnaire anglais");
  return words;
}

async function setLanguage(page, code) {
  await page.evaluate(lang => {
    const select = document.getElementById("response-language");
    select.value = lang;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }, code);
  await page.waitForFunction(lang => document.documentElement.lang === lang, code, { timeout: 10000 });
}

(async () => {
  console.log(`desktop-smoke: launching ${BROWSER}`);
  const browser = await playwright[BROWSER].launch({
    headless: true,
    ...(BROWSER === "chromium" && process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {}),
  });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));

    await page.goto(`${BASE}/index.html`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#dictionary-btn", { timeout: 20000 });

    // ── 1. English shell on a desktop viewport ────────────────────────────
    await setLanguage(page, "en");
    const shellText = await page.evaluate(() => {
      const parts = [];
      for (const selector of ["#academy-btn", "#dictionary-btn", "#menu-btn", "#send-btn"]) {
        const node = document.querySelector(selector);
        if (node) parts.push(node.innerText || node.getAttribute("aria-label") || "");
      }
      const input = document.getElementById("message-input");
      if (input) parts.push(input.getAttribute("placeholder") || "");
      const search = document.getElementById("dict-search");
      if (search) parts.push(search.getAttribute("placeholder") || "");
      return parts.join(" | ");
    });
    for (const pattern of FRENCH_RESIDUE) {
      assert.doesNotMatch(shellText, pattern,
        `aucun libellé français ne doit subsister en mode anglais (${pattern}): ${shellText}`);
    }
    console.log("desktop-smoke: English shell OK");

    // ── 2. The dictionary exposes generated drafts, never as human work ───
    await page.click("#dictionary-btn");
    await page.waitForSelector("#dictionary-modal.visible", { timeout: 20000 });
    let found = null;
    for (const word of draftWords()) {
      await page.fill("#dict-search", "");
      await page.fill("#dict-search", word);
      await page.waitForTimeout(250);
      const card = await page.evaluate(() => {
        const node = document.querySelector("#dict-results .dict-translation");
        return node ? { text: node.textContent || "", badge: (node.querySelector(".pair-badge") || {}).textContent || "" } : null;
      });
      if (card && /machine translation|pending human review/i.test(card.text)) { found = { word, ...card }; break; }
    }
    assert.ok(found, "au moins une carte du dictionnaire doit afficher un brouillon machine étiqueté");
    assert.doesNotMatch(found.text, /human-verified/i,
      `un brouillon machine ne doit jamais être présenté comme vérifié: ${found.text}`);
    console.log(`desktop-smoke: machine draft labelled for "${found.word}"`);

    // ── 3. The choice survives a reload ──────────────────────────────────
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.documentElement.lang === "en", null, { timeout: 20000 });
    const academyLabel = (await page.locator("#academy-btn").innerText()).trim();
    assert.match(academyLabel, /academy/i, `l'anglais doit persister après actualisation, obtenu: ${academyLabel}`);
    console.log("desktop-smoke: English persisted after reload");

    // ── 4. Full return to French ─────────────────────────────────────────
    await setLanguage(page, "fr");
    const frLabel = (await page.locator("#academy-btn").innerText()).trim();
    assert.match(frLabel, /académie/i, `le français doit revenir intégralement, obtenu: ${frLabel}`);
    await page.click("#dictionary-btn");
    await page.waitForSelector("#dictionary-modal.visible", { timeout: 20000 });
    await page.fill("#dict-search", found.word);
    await page.waitForTimeout(250);
    const frCard = await page.evaluate(() => {
      const node = document.querySelector("#dict-results .dict-translation");
      return node ? node.textContent || "" : "";
    });
    assert.doesNotMatch(frCard, /pending human review/i,
      "en mode français, le dictionnaire doit afficher la glose française, pas un statut anglais");
    console.log("desktop-smoke: French restored");

    assert.deepEqual(pageErrors, [], "aucune erreur JavaScript ne doit survenir en navigation bureau");
    console.log(`Desktop smoke passed on ${BROWSER}: English shell, labelled drafts, persistence, French restore.`);
  } finally {
    await Promise.race([browser.close(), new Promise(resolve => setTimeout(resolve, 5000))]);
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
