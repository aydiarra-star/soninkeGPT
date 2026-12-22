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
    const smoke = await page.evaluate(() => {
      const modal = document.querySelector("#an-dutu-modal");
      const trigger = document.querySelector("#an-dutu-btn");
      if (!window.SoninkeAnDutu || !modal || !trigger) return { initialized: false };
      trigger.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
      const opened = modal.classList.contains("visible") && modal.getAttribute("aria-hidden") === "false";
      const categories = modal.querySelectorAll("[data-an-dutu-category]");
      const timelineCount = modal.querySelectorAll("#an-dutu-timeline li").length;
      const category = modal.querySelector('[data-an-dutu-category="culture"]');
      if (category) category.click();
      const cultureFiltered = category?.getAttribute("aria-pressed") === "true" && modal.querySelector("#an-dutu-articles")?.innerText.includes("Tresses ancestrales");
      const history = modal.querySelector('[data-an-dutu-category="histoire"]');
      if (history) history.click();
      const search = modal.querySelector("#an-dutu-search");
      if (search) { search.value = "Assouan"; search.dispatchEvent(new Event("input", { bubbles: true })); }
      const searchWorks = modal.querySelector("#an-dutu-articles")?.innerText.includes("Assouan");
      const readButton = modal.querySelector('[data-an-dutu-read="assouan-nubie"]');
      if (readButton) readButton.click();
      const updatedReadButton = modal.querySelector('[data-an-dutu-read="assouan-nubie"]');
      const progressLabel = modal.querySelector("#an-dutu-progress-label")?.innerText || "";
      const progressWorks = updatedReadButton?.getAttribute("aria-pressed") === "true" && /1\s*\/\s*10/.test(progressLabel);
      const categoryField = document.querySelector("#an-dutu-contribution-category");
      const ingredients = document.querySelector("#an-dutu-ingredients");
      if (categoryField && ingredients) {
        categoryField.value = "recette";
        categoryField.dispatchEvent(new Event("change", { bubbles: true }));
        ingredients.value = "Contact personne@example.org";
        ingredients.dispatchEvent(new Event("input", { bubbles: true }));
      }
      const privacyWorks = /adresse e-mail/i.test(document.querySelector("#an-dutu-privacy-status")?.textContent || "");
      document.querySelector("#an-dutu-close")?.click();
      const closed = modal.getAttribute("aria-hidden") === "true" && trigger.getAttribute("aria-expanded") === "false";
      return { initialized: true, opened, categoryCount: categories.length, timelineCount, cultureFiltered: Boolean(cultureFiltered), searchWorks: Boolean(searchWorks), progressWorks: Boolean(progressWorks), privacyWorks, closed };
    });
    assert.equal(smoke.initialized, true);
    assert.equal(smoke.opened, true, "Le panneau An Dutu doit s’ouvrir.");
    assert.equal(smoke.categoryCount, 4);
    assert.equal(smoke.timelineCount, 7);
    assert.equal(smoke.cultureFiltered, true);
    assert.equal(smoke.searchWorks, true);
    assert.equal(smoke.progressWorks, true);
    assert.equal(smoke.privacyWorks, true);
    assert.equal(smoke.closed, true);
    console.log("An Dutu Chromium mobile smoke:", JSON.stringify(smoke));
    assert.deepEqual(pageErrors, [], "Aucune exception JavaScript ne doit survenir pendant le parcours.");
    console.log("An Dutu Chromium mobile smoke: OK (open, categories, timeline, search, reading progress, close).");
  } finally {
    clearTimeout(timeout);
    if (browser) await Promise.race([browser.close(), new Promise(resolve => setTimeout(resolve, 3000))]);
    server.kill("SIGTERM");
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
