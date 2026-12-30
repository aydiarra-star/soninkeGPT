/* Real Chromium smoke test for the published Académie interface. */
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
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
          if (html.includes('id="menu-btn"') && html.includes('id="academy-btn"')) { ready = true; break; }
        }
      } catch {}
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    assert.ok(ready, "Le serveur statique local doit démarrer.");
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true });
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    // Keep this UI smoke independent from full-corpus download and indexing.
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
    await page.locator("#menu-btn").click();
    await page.waitForFunction(() => document.querySelector("#sidebar")?.classList.contains("open"), null, { timeout: 5000 });
    await page.locator("#academy-btn").scrollIntoViewIfNeeded();
    await page.locator("#academy-btn").click();
    // Le module Académie est chargé à la demande : attendre son ouverture réelle
    // avant de vérifier que le menu mobile a été refermé.
    await page.waitForFunction(() => document.querySelector("#academy-modal")?.classList.contains("visible"), null, { timeout: 10000 });
    const opened = await page.evaluate(() => ({
      triggerExists: Boolean(document.querySelector("#academy-btn")),
      sidebarOpen: Boolean(document.querySelector("#sidebar")?.classList.contains("open")),
      menuExpanded: document.querySelector("#menu-btn")?.getAttribute("aria-expanded")
    }));
    assert.equal(opened.triggerExists, true, "Le déclencheur Académie doit exister.");
    assert.equal(opened.sidebarOpen, false, "Le panneau Académie doit refermer le menu mobile.");
    assert.equal(opened.menuExpanded, "false", "L'état ARIA du menu doit être refermé avec le panneau.");
    await page.waitForFunction(() => document.querySelector("#academy-modal")?.classList.contains("visible"), null, { timeout: 5000 });
    const modal = page.locator("#academy-modal");
    await modal.waitFor({ state: "visible" });
    await page.waitForFunction(() => document.querySelector("#academy-modal")?.getAttribute("aria-hidden") === "false", null, { timeout: 5000 });
    assert.equal(await modal.locator("[data-academy-level]").count(), 5);
    for (const level of ["debutant", "elementaire", "intermediaire", "avance", "maitrise"]) {
      await page.evaluate(value => document.querySelector(`#academy-modal [data-academy-level="${value}"]`)?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window })), level);
      await page.waitForFunction(value => {
        const active = document.querySelector("#academy-modal [data-academy-level].active");
        return active && active.dataset.academyLevel === value;
      }, level);
    }
    await page.evaluate(() => document.querySelector('#academy-modal [data-academy-level="debutant"]')?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window })));
    await page.evaluate(() => document.querySelector("#academy-close")?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window })));
    await page.waitForFunction(() => document.querySelector("#academy-modal")?.getAttribute("aria-hidden") === "true", null, { timeout: 5000 });
    assert.equal(await page.locator("#academy-btn").getAttribute("aria-expanded"), "false");
    await page.locator("#menu-btn").click();
    await page.waitForFunction(() => document.querySelector("#sidebar")?.classList.contains("open"), null, { timeout: 5000 });
    await page.locator("#academy-btn").click();
    const reopened = await page.locator("#academy-btn").count();
    assert.equal(reopened, 1, "Le menu et l’Académie doivent pouvoir être rouverts.");
    await modal.waitFor({ state: "visible" });
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => document.querySelector("#academy-modal")?.getAttribute("aria-hidden") === "true", null, { timeout: 5000 });
    assert.equal(await page.locator("#academy-btn").getAttribute("aria-expanded"), "false", "Escape doit refermer la fenêtre et réinitialiser ARIA.");
    await page.locator("#menu-btn").click();
    await page.waitForFunction(() => document.querySelector("#sidebar")?.classList.contains("open"), null, { timeout: 5000 });
    await page.locator("#academy-btn").click();
    assert.equal(await page.locator("#academy-btn").count(), 1);
    await modal.waitFor({ state: "visible" });
    await page.evaluate(() => document.querySelector("#academy-modal")?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window })));
    await page.waitForFunction(() => document.querySelector("#academy-modal")?.getAttribute("aria-hidden") === "true", null, { timeout: 5000 });
    assert.deepEqual(pageErrors, [], "Aucune exception JavaScript ne doit survenir pendant le parcours.");
    console.log("Academy Chromium mobile smoke: OK (open, five levels, close, reopen, backdrop close).");
  } finally {
    if (browser) await browser.close();
    server.kill("SIGTERM");
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
