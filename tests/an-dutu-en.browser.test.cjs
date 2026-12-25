/* Real Chromium EN-mode test for the An Dutu interface (CI-only).
 * Verifies in a real browser: timeline periods/titles in English, no French
 * leaks in the An Dutu modal, and hot FR→EN→FR switching. */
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
          if (html.includes('id="menu-btn"') && html.includes('id="an-dutu-btn"')) { ready = true; break; }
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

    const openAnDutu = async () => {
      await page.evaluate(() => {
        const sidebar = document.querySelector("#sidebar");
        const menu = document.querySelector("#menu-btn");
        if (sidebar && !sidebar.classList.contains("open")) menu?.click();
      });
      await page.waitForFunction(() => document.querySelector("#sidebar")?.classList.contains("open"), null, { timeout: 5000 });
      await page.evaluate(() => document.querySelector("#an-dutu-btn")?.click());
      await page.waitForFunction(() => document.querySelector("#an-dutu-modal")?.getAttribute("aria-hidden") === "false", null, { timeout: 5000 });
      await page.waitForFunction(() => (document.querySelector("#an-dutu-timeline")?.children.length || 0) > 0, null, { timeout: 5000 });
    };

    await openAnDutu();

    // ── Switch to EN (hot, no reload) ────────────────────────────────
    await page.evaluate(() => window.SoninkeI18n.setLanguage("en"));
    await page.waitForFunction(() => window.SoninkeI18n.getLanguage() === "en");
    await page.waitForTimeout(300);

    const timeline = await page.evaluate(() => {
      const items = [...document.querySelectorAll("#an-dutu-timeline .an-dutu-timeline-item")];
      return items.map(li => ({
        period: li.querySelector(".an-dutu-timeline-period")?.textContent.trim() || "",
        title: li.querySelector("strong")?.textContent.trim() || "",
      }));
    });
    assert.ok(timeline.length >= 7, `La frise doit contenir au moins 7 entrées (reçu: ${timeline.length}).`);
    const periods = timeline.map(t => t.period);
    assert.ok(periods.includes("9th century CE"), `La période « IXe siècle de notre ère » doit être en anglais (reçu: ${periods.join(" | ")}).`);
    assert.ok(periods.includes("Contemporary era"), `La période « Époque contemporaine » doit être en anglais (reçu: ${periods.join(" | ")}).`);
    const titles = timeline.map(t => t.title);
    assert.ok(titles.some(t => t.includes("Dhar Tichitt and the ancient societies of the Sahel")), `Le titre « Dhar Tichitt et les sociétés anciennes du Sahel » doit être en anglais (reçu: ${titles.join(" | ")}).`);
    assert.ok(titles.some(t => t.includes("Dinga and the traditions of the East")), `Le titre « Dinga et les traditions de l'Est » doit être en anglais (reçu: ${titles.join(" | ")}).`);

    // French leak scan inside the An Dutu modal (Soninke subtrees excluded).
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
      const modal = document.querySelector("#an-dutu-modal");
      if (!modal) return ["#an-dutu-modal absent"];
      const found = [];
      const walker = document.createTreeWalker(modal, 4 /* TEXT_NODE */);
      let node;
      while ((node = walker.nextNode())) {
        const t = (node.data || "").trim();
        if (!t || t.length < 4) continue;
        const el = node.parentElement;
        if (!el) continue;
        if (el.closest('[lang="snk"]') || el.closest("[data-preserve-language]")) continue;
        if (t.startsWith("[")) continue;
        if (looksFrench(t)) found.push(t.slice(0, 120));
      }
      return found;
    });
    assert.deepEqual(leaks, [], "Aucune fuite française dans la modale An Dutu en mode EN.");

    // ── Hot switch back to FR ────────────────────────────────────────
    await page.evaluate(() => window.SoninkeI18n.setLanguage("fr"));
    await page.waitForFunction(() => window.SoninkeI18n.getLanguage() === "fr");
    await page.waitForTimeout(300);
    const frPeriods = await page.$$eval("#an-dutu-timeline .an-dutu-timeline-period", els => els.map(el => el.textContent.trim()));
    assert.ok(frPeriods.includes("IXe siècle de notre ère"), `La période doit réapparaître en français (reçu: ${frPeriods.join(" | ")}).`);
    assert.ok(frPeriods.includes("Époque contemporaine"), `La période contemporaine doit réapparaître en français (reçu: ${frPeriods.join(" | ")}).`);

    assert.deepEqual(pageErrors, [], "Aucune exception JavaScript pendant le parcours EN.");
    console.log("An Dutu EN Chromium test: OK (EN timeline, no FR leaks, hot switch).");
  } finally {
    if (browser) await browser.close();
    server.kill("SIGTERM");
  }
})().catch(error => {
  const detail = String((error && error.message) || error).replace(/[\r\n]+/g, " ").slice(0, 500);
  console.log(`::error title=%s (${BROWSER})::${detail}`.replace("%s", "an-dutu-en"));
  console.error(error);
  process.exitCode = 1;
});
