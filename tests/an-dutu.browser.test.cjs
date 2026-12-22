/* Real Chromium mobile smoke test for An Dutu. */
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { spawn } = require("node:child_process");

(async () => {
  const port = Number(process.env.PORT || (20000 + (process.pid % 20000)));
  const baseURL = process.env.BASE_URL || `http://127.0.0.1:${port}/`;
  const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { stdio: "ignore" });
  let browser;
  const timeout = setTimeout(() => { console.error("An Dutu browser smoke exceeded 90 seconds."); process.exit(1); }, 90000);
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
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true });
    page.setDefaultTimeout(5000);
    page.setDefaultNavigationTimeout(10000);
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    await page.goto(baseURL, { waitUntil: "load" });
    const domState = await page.evaluate(() => ({
      url: location.href,
      title: document.title,
      trigger: Boolean(document.querySelector("#an-dutu-btn")),
      modal: Boolean(document.querySelector("#an-dutu-modal")),
      sidebar: Boolean(document.querySelector("#sidebar")),
      script: Boolean(document.querySelector('script[src^="an-dutu.js"]')),
      bodyStart: document.body ? document.body.innerHTML.slice(0, 500) : ""
    }));
    console.log("An Dutu Chromium DOM:", JSON.stringify(domState));
    assert.ok(domState.trigger && domState.modal, "Le document servi doit contenir le bouton et le panneau An Dutu.");
    const initialized = await page.evaluate(() => Boolean(window.SoninkeAnDutu));
    assert.equal(initialized, true, "Le module An Dutu doit être chargé dans le document.");
    const opened = await page.evaluate(() => {
      const menu = document.querySelector("#menu-btn");
      const trigger = document.querySelector("#an-dutu-btn");
      if (menu) menu.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
      if (trigger) trigger.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
      return { menuExists: Boolean(menu), triggerExists: Boolean(trigger), sidebarOpen: Boolean(document.querySelector("#sidebar")?.classList.contains("open")), modalVisible: Boolean(document.querySelector("#an-dutu-modal")?.classList.contains("visible")) };
    });
    assert.equal(opened.triggerExists, true, "Le déclencheur An Dutu doit exister.");
    console.log("An Dutu browser checkpoint: activation state " + JSON.stringify({ ...opened, pageErrors }));
    try {
      await page.waitForFunction(() => document.querySelector("#an-dutu-modal")?.classList.contains("visible"), null, { timeout: 5000 });
    } catch (error) {
      const diagnostic = await page.evaluate(() => ({
        api: Boolean(window.SoninkeAnDutu),
        ariaExpanded: document.querySelector("#an-dutu-btn")?.getAttribute("aria-expanded"),
        ariaHidden: document.querySelector("#an-dutu-modal")?.getAttribute("aria-hidden"),
        modalVisible: document.querySelector("#an-dutu-modal")?.classList.contains("visible")
      }));
      throw new Error("An Dutu ne s'est pas ouvert : " + JSON.stringify({ diagnostic, pageErrors, cause: error.message }));
    }
    const modal = page.locator("#an-dutu-modal");
    await modal.waitFor({ state: "visible" });
    await page.waitForFunction(() => document.querySelector("#an-dutu-modal")?.getAttribute("aria-hidden") === "false", null, { timeout: 5000 });

    console.log("An Dutu browser checkpoint: modal opened.");
    const privacyWarning = await page.evaluate(() => {
      const category = document.querySelector("#an-dutu-contribution-category");
      const ingredients = document.querySelector("#an-dutu-ingredients");
      if (!category || !ingredients) return "missing-fields";
      category.value = "recette";
      category.dispatchEvent(new Event("change", { bubbles: true }));
      ingredients.value = "Contact personne@example.org";
      ingredients.dispatchEvent(new Event("input", { bubbles: true }));
      return document.querySelector("#an-dutu-privacy-status")?.textContent || "";
    });
    assert.match(privacyWarning, /adresse e-mail/i, "Le contrôle de confidentialité doit aussi surveiller les champs de recette.");
    assert.equal(await modal.locator("[data-an-dutu-category]").count(), 4);
    assert.equal(await modal.locator("#an-dutu-timeline li").count(), 7);

    console.log("An Dutu browser checkpoint: initial structure verified.");
    await modal.locator('[data-an-dutu-category="culture"]').click();
    await page.waitForFunction(() => document.querySelector('#an-dutu-categories [data-an-dutu-category="culture"]')?.getAttribute("aria-pressed") === "true", null, { timeout: 5000 });
    assert.match(await modal.locator("#an-dutu-articles").innerText(), /Tresses ancestrales/i);

    console.log("An Dutu browser checkpoint: category filtering verified.");
    await modal.locator('[data-an-dutu-category="histoire"]').click();
    await modal.locator("#an-dutu-search").fill("Assouan");
    await page.waitForFunction(() => document.querySelector("#an-dutu-articles")?.innerText.includes("Assouan"), null, { timeout: 5000 });
    console.log("An Dutu browser checkpoint: search verified.");
    const readButton = modal.locator('[data-an-dutu-read="assouan-nubie"]');
    await readButton.click();
    assert.equal(await readButton.getAttribute("aria-pressed"), "true");
    assert.match(await modal.locator("#an-dutu-progress-label").innerText(), /1\s*\/\s*10/);

    console.log("An Dutu browser checkpoint: reading progress verified.");
    await page.locator("#an-dutu-close").click();
    await page.waitForFunction(() => document.querySelector("#an-dutu-modal")?.getAttribute("aria-hidden") === "true", null, { timeout: 5000 });
    assert.equal(await page.locator("#an-dutu-btn").getAttribute("aria-expanded"), "false");
    assert.deepEqual(pageErrors, [], "Aucune exception JavaScript ne doit survenir pendant le parcours.");
    console.log("An Dutu Chromium mobile smoke: OK (open, categories, timeline, search, reading progress, close).");
  } finally {
    clearTimeout(timeout);
    if (browser) await Promise.race([browser.close(), new Promise(resolve => setTimeout(resolve, 3000))]);
    server.kill("SIGTERM");
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
