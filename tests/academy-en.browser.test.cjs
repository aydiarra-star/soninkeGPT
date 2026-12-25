/* Real Chromium EN-mode test for the Académie interface (CI-only).
 * Verifies in a real browser: level labels in English, no French leaks in
 * the Académie modal, hot FR→EN→FR switching and EN persistence after reload. */
const assert = require("node:assert/strict");
const playwright = require("playwright");
// PW_BROWSER=webkit runs the same English checks on the Safari engine.
const BROWSER = process.env.PW_BROWSER === "webkit" ? "webkit" : "chromium";
const engine = playwright[BROWSER];
const { spawn } = require("node:child_process");
const net = require("node:net");

async function getAvailablePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const port = probe.address().port;
      probe.close(error => error ? reject(error) : resolve(port));
    });
  });
}

// Same detector family as tests/i18n-runtime.test.cjs (kept in sync manually).
const FR_FW = /\b(le|la|les|des|une|un|du|au|aux|et|est|sont|pour|avec|dans|par|sur|pas|plus|tous|toutes|toute|cette|ces|cet|ceux|qui|que|quoi|comment|pourquoi|quand|votre|vos|nous|vous|aussi|très|encore|mais|donc|car|où|être|ont|leur|leurs|son|sa|ses|mon|ma|mes|ton|ta|tes|cela|celui|aucun|aucune|jamais|toujours|peut|doit|doivent|peuvent|fait|faire|eux|elles|ils|elle|après|avant|sans|vers|entre|chez|déjà|lorsque|puis|ainsi|jusqu|afin|parce|celle|celles|près|dessus|dessous|maintenant|parfois|ici|là|leur)\b/g;
const FR_CONTRACTION = /[lndmts]’|\bn’|\bqu’|\bd’|\bf’|\bs’|\bj’|\bm’|\bc’|\bt’/;
const FR_CHARS = /[àâçéèêëîïôûùüÿœ]/;
function looksFrench(t) {
  if (!t) return false;
  if (FR_CONTRACTION.test(t)) return true;
  FR_FW.lastIndex = 0;
  const fw = (t.match(FR_FW) || []).length;
  if (fw >= 2) return true;
  if (fw >= 1 && FR_CHARS.test(t)) return true;
  if (FR_CHARS.test(t) && /le |la |les |des |une |est |pas |pour |avec /.test(t)) return true;
  return false;
}

(async () => {
  const port = Number(process.env.PORT || await getAvailablePort());
  const baseURL = process.env.BASE_URL || `http://127.0.0.1:${port}/`;
  const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { stdio: "ignore" });
  let browser;
  try {
    let ready = false;
    for (let attempt = 0; attempt < 40; attempt += 1) {
      try {
        const response = await fetch(baseURL);
        if (response.ok) {
          const html = await response.text();
          if (html.includes('id="menu-btn"') && html.includes('id="academy-btn"')) { ready = true; break; }
        }
      } catch {}
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    assert.ok(ready, "Le serveur statique local doit démarrer.");
    browser = await engine.launch({ headless: true, ...(BROWSER === "chromium" && process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {}) });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true });
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    const corpusFixture = async route => {
      const url = new URL(route.request().url());
      if (url.pathname.endsWith("/lexique-soninke-fr-base.csv")) {
        await route.fulfill({
          status: 200,
          contentType: "text/csv; charset=utf-8",
          body: "id;soninke;francais;categorie;source;statut;variantes;exemple_original;definition;definition_statut\nfixture-1;test;essai;test;fixture;valide_par_referent_linguistique;;;;"
        });
        return;
      }
      if (url.pathname.endsWith("/voice-memory.json")) {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ model: "fixture", audio: [], references: [] }) });
        return;
      }
      if (url.pathname.endsWith("/non-soninke-forms.json")) {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ excluded: [] }) });
        return;
      }
      await route.fulfill({ status: 200, contentType: "text/plain; charset=utf-8", body: "" });
    };
    await page.route("**/data/**", corpusFixture);
    await page.route("**/reports/**", corpusFixture);
    await page.goto(baseURL, { waitUntil: "commit" });
    await page.waitForLoadState("domcontentloaded", { timeout: 15000 });
    await page.waitForFunction(() => Boolean(window.SoninkeI18n), null, { timeout: 10000 });

    const openAcademy = async () => {
      await page.evaluate(() => {
        const sidebar = document.querySelector("#sidebar");
        const menu = document.querySelector("#menu-btn");
        if (sidebar && !sidebar.classList.contains("open")) menu?.click();
      });
      await page.waitForFunction(() => document.querySelector("#sidebar")?.classList.contains("open"), null, { timeout: 5000 });
      await page.evaluate(() => document.querySelector("#academy-btn")?.click());
      await page.waitForFunction(() => document.querySelector("#academy-modal")?.classList.contains("visible"), null, { timeout: 5000 });
    };

    await openAcademy();

    // ── Switch to EN (hot, no reload) ────────────────────────────────
    await page.evaluate(() => window.SoninkeI18n.setLanguage("en"));
    await page.waitForFunction(() => window.SoninkeI18n.getLanguage() === "en");
    await page.waitForTimeout(300);

    const levelTexts = await page.$$eval("#academy-modal [data-academy-level]", els => els.map(el => el.textContent.trim()));
    assert.equal(levelTexts.length, 5, "Cinq niveaux doivent être présents.");
    const expectedEN = ["Beginner", "Elementary", "Intermediate", "Advanced", "Mastery"];
    for (const label of expectedEN) {
      assert.ok(levelTexts.some(t => t.includes(label)), `Le niveau « ${label} » doit être affiché en anglais (reçu: ${levelTexts.join(" | ")}).`);
    }

    // French leak scan inside the Académie modal (Soninke subtrees excluded).
    const leaks = await page.evaluate(() => {
      const FR_FW = /\b(le|la|les|des|une|un|du|au|aux|et|est|sont|pour|avec|dans|par|sur|pas|plus|tous|toutes|toute|cette|ces|cet|ceux|qui|que|quoi|comment|pourquoi|quand|votre|vos|nous|vous|aussi|très|encore|mais|donc|car|où|être|ont|leur|leurs|son|sa|ses|mon|ma|mes|ton|ta|tes|cela|celui|aucun|aucune|jamais|toujours|peut|doit|doivent|peuvent|fait|faire|eux|elles|ils|elle|après|avant|sans|vers|entre|chez|déjà|lorsque|puis|ainsi|jusqu|afin|parce|celle|celles|près|dessus|dessous|maintenant|parfois|ici|là|leur)\b/g;
      const FR_CONTRACTION = /[lndmts]’|\bn’|\bqu’|\bd’|\bf’|\bs’|\bj’|\bm’|\bc’|\bt’/;
      const FR_CHARS = /[àâçéèêëîïôûùüÿœ]/;
      const looksFrench = t => {
        if (!t) return false;
        if (FR_CONTRACTION.test(t)) return true;
        FR_FW.lastIndex = 0;
        const fw = (t.match(FR_FW) || []).length;
        if (fw >= 2) return true;
        if (fw >= 1 && FR_CHARS.test(t)) return true;
        if (FR_CHARS.test(t) && /le |la |les |des |une |est |pas |pour |avec /.test(t)) return true;
        return false;
      };
      const modal = document.querySelector("#academy-modal");
      if (!modal) return ["#academy-modal absent"];
      const found = [];
      const walker = document.createTreeWalker(modal, 4 /* TEXT_NODE */);
      let node;
      while ((node = walker.nextNode())) {
        const t = (node.data || "").trim();
        if (!t || t.length < 4) continue;
        const el = node.parentElement;
        if (!el) continue;
        // Soninké forms are content, not UI. French *editorial* content is
        // allowed only when the app declares it with lang="fr" (the Académie
        // lessons are still written in French); any unmarked French is a leak.
        if (el.closest('[lang="snk"]') || el.closest("[data-preserve-language]")) continue;
        if (el.closest('[lang="fr"]')) continue;
        if (t.startsWith("[")) continue;
        if (looksFrench(t)) found.push(t.slice(0, 120));
      }
      return found;
    });
    assert.deepEqual(leaks, [], "Aucune fuite française dans la modale Académie en mode EN.");

    // The remaining French lessons must never be passed off as English UI:
    // they are declared with lang="fr" and announced in English.
    const declared = await page.evaluate(() => {
      const modal = document.querySelector("#academy-modal");
      const notice = modal && modal.querySelector("[data-academy-language-notice]");
      const french = modal ? modal.querySelectorAll('[lang="fr"]').length : 0;
      return { notice: notice ? notice.textContent.trim() : "", french };
    });
    assert.match(declared.notice, /written in French/i,
      `le contenu pédagogique français doit être annoncé en anglais (reçu: ${JSON.stringify(declared.notice)})`);
    assert.ok(declared.french > 0,
      "le contenu pédagogique français doit être déclaré avec lang=\"fr\", pas présenté comme de l'interface anglaise");

    // ── Hot switch back to FR ────────────────────────────────────────
    await page.evaluate(() => window.SoninkeI18n.setLanguage("fr"));
    await page.waitForFunction(() => window.SoninkeI18n.getLanguage() === "fr");
    await page.waitForTimeout(300);
    const frTexts = await page.$$eval("#academy-modal [data-academy-level]", els => els.map(el => el.textContent.trim()));
    for (const label of ["Débutant", "Élémentaire", "Intermédiaire", "Avancé", "Maîtrise"]) {
      assert.ok(frTexts.some(t => t.includes(label)), `Le niveau « ${label} » doit réapparaître en français (reçu: ${frTexts.join(" | ")}).`);
    }

    // ── EN persisted after reload ────────────────────────────────────
    await page.evaluate(() => window.SoninkeI18n.setLanguage("en"));
    await page.waitForFunction(() => localStorage.getItem("soninkegpt_response_language") === "en");
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => Boolean(window.SoninkeI18n), null, { timeout: 10000 });
    assert.equal(await page.evaluate(() => window.SoninkeI18n.getLanguage()), "en", "La langue EN doit persister après rechargement.");
    await openAcademy();
    const persisted = await page.$$eval("#academy-modal [data-academy-level]", els => els.map(el => el.textContent.trim()));
    assert.ok(persisted.some(t => t.includes("Beginner")), `Les niveaux doivent rester en anglais après rechargement (reçu: ${persisted.join(" | ")}).`);

    assert.deepEqual(pageErrors, [], "Aucune exception JavaScript pendant le parcours EN.");
    console.log("Academy EN Chromium test: OK (EN labels, no FR leaks, hot switch, persistence).");
  } finally {
    if (browser) await browser.close();
    server.kill("SIGTERM");
  }
})().catch(error => {
  const detail = String((error && error.message) || error).replace(/[\r\n]+/g, " ").slice(0, 500);
  console.log(`::error title=%s (${BROWSER})::${detail}`.replace("%s", "academy-en"));
  console.error(error);
  process.exitCode = 1;
});
