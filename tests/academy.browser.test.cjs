/* Real Chromium smoke test for the published Académie interface. */
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { spawn } = require("node:child_process");

(async () => {
  const port = Number(process.env.PORT || (20000 + (process.pid % 20000)));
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
    await page.goto(baseURL, { waitUntil: "domcontentloaded" });
    const opened = await page.evaluate(() => {
      if (typeof openSidebar === "function") openSidebar();
      const trigger = document.querySelector("#academy-btn");
      if (trigger) trigger.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
      return { triggerExists: Boolean(trigger), sidebarOpen: Boolean(document.querySelector("#sidebar")?.classList.contains("open")) };
    });
    assert.equal(opened.triggerExists, true, "Le déclencheur Académie doit exister.");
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
    const reopened = await page.evaluate(() => {
      if (typeof openSidebar === "function") openSidebar();
      const trigger = document.querySelector("#academy-btn");
      if (trigger) trigger.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
      return Boolean(trigger);
    });
    assert.equal(reopened, true, "Le menu et l’Académie doivent pouvoir être rouverts.");
    await modal.waitFor({ state: "visible" });
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => document.querySelector("#academy-modal")?.getAttribute("aria-hidden") === "true", null, { timeout: 5000 });
    assert.equal(await page.locator("#academy-btn").getAttribute("aria-expanded"), "false", "Escape doit refermer la fenêtre et réinitialiser ARIA.");
    const reopenedForBackdrop = await page.evaluate(() => {
      if (typeof openSidebar === "function") openSidebar();
      const trigger = document.querySelector("#academy-btn");
      if (trigger) trigger.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
      return Boolean(trigger);
    });
    assert.equal(reopenedForBackdrop, true);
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
