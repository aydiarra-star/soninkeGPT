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
  const step = async (name, action) => {
    console.log("An Dutu browser step:", name);
    let timer;
    try {
      return await Promise.race([
        Promise.resolve().then(action),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error("Étape Chromium bloquée : " + name)), 15000);
        })
      ]);
    } finally {
      clearTimeout(timer);
    }
  };
  try {
    let ready = false;
    for (let attempt = 0; attempt < 40; attempt += 1) {
      try {
        const response = await fetch(baseURL);
        if (response.ok && (await response.text()).includes('id="an-dutu-btn"')) { ready = true; break; }
      } catch {}
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    assert.ok(ready, "Le serveur statique local doit démarrer.");
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true });
    page.setDefaultTimeout(10000);
    page.setDefaultNavigationTimeout(10000);
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    await step("chargement", () => page.goto(baseURL, { waitUntil: "load" }));
    const initialized = await step("initialisation", () => page.evaluate(() => Boolean(window.SoninkeAnDutu && document.querySelector("#an-dutu-modal") && document.querySelector("#an-dutu-btn"))));
    assert.equal(initialized, true, "Le module An Dutu doit être initialisé.");

    await step("ouverture du menu mobile", async () => {
      const menuState = await page.evaluate(() => {
        const sidebar = document.querySelector("#sidebar");
        if (!sidebar) return { exists: false, open: false, className: "" };
        if (typeof window.openSidebar === "function") window.openSidebar();
        else sidebar.classList.add("open");
        return { exists: true, open: sidebar.classList.contains("open"), className: sidebar.className };
      });
      const triggerState = await page.evaluate(() => {
        const node = document.querySelector("#an-dutu-btn");
        if (!node) return { count: 0 };
        const style = getComputedStyle(node);
        const rect = node.getBoundingClientRect();
        return {
          count: document.querySelectorAll("#an-dutu-btn").length,
          connected: node.isConnected,
          display: style.display,
          visibility: style.visibility,
          opacity: style.opacity,
          rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
          parent: node.parentElement?.className || ""
        };
      });
      console.log("An Dutu mobile sidebar:", JSON.stringify({ menuState, triggerState }));
      assert.equal(menuState.exists, true, "Le menu latéral doit exister.");
      assert.equal(menuState.open, true, "Le menu latéral doit être ouvert avant de sélectionner An Dutu.");
      assert.equal(triggerState.count, 1, "Le bouton An Dutu doit rester dans le DOM après ouverture du menu.");
    });
    await step("ouverture", async () => {
      await page.locator("#an-dutu-btn").click({ timeout: 10000 });
      await page.waitForFunction(() => {
        const modal = document.querySelector("#an-dutu-modal");
        return modal && modal.classList.contains("visible") && modal.getAttribute("aria-hidden") === "false";
      }, { timeout: 10000 });
    });
    const opened = await page.evaluate(() => {
      const modal = document.querySelector("#an-dutu-modal");
      return modal.classList.contains("visible") && modal.getAttribute("aria-hidden") === "false";
    });
    assert.equal(opened, true, "Le panneau An Dutu doit s’ouvrir.");

    const categoryCount = await step("catégories", () => page.evaluate(() => document.querySelectorAll("#an-dutu-modal [data-an-dutu-category]").length));
    const timelineCount = await page.evaluate(() => document.querySelectorAll("#an-dutu-timeline li").length);
    assert.equal(categoryCount, 4);
    assert.equal(timelineCount, 7);

    await step("filtre culture", () => page.evaluate(() => document.querySelector('#an-dutu-modal [data-an-dutu-category="culture"]').click()));
    const cultureFiltered = await page.evaluate(() => {
      const modal = document.querySelector("#an-dutu-modal");
      const button = modal.querySelector('[data-an-dutu-category="culture"]');
      return button.getAttribute("aria-pressed") === "true" && modal.querySelector("#an-dutu-articles").innerText.includes("Tresses ancestrales");
    });
    assert.equal(cultureFiltered, true);

    await step("filtre histoire", () => page.evaluate(() => document.querySelector('#an-dutu-modal [data-an-dutu-category="histoire"]').click()));
    await step("recherche", () => page.evaluate(() => {
      const search = document.querySelector("#an-dutu-search");
      search.value = "Assouan";
      search.dispatchEvent(new Event("input", { bubbles: true }));
    }));
    const searchWorks = await page.evaluate(() => document.querySelector("#an-dutu-articles").innerText.includes("Assouan"));
    assert.equal(searchWorks, true);

    await step("progression de lecture", () => page.evaluate(() => document.querySelector('#an-dutu-modal [data-an-dutu-read="assouan-nubie"]').click()));
    const progressWorks = await page.evaluate(() => {
      const button = document.querySelector('#an-dutu-modal [data-an-dutu-read="assouan-nubie"]');
      const label = document.querySelector("#an-dutu-progress-label")?.innerText || "";
      return button?.getAttribute("aria-pressed") === "true" && /1\s*\/\s*10/.test(label);
    });
    assert.equal(progressWorks, true);

    const privacyWorks = await step("confidentialité", () => page.evaluate(() => {
      const category = document.querySelector("#an-dutu-contribution-category");
      const ingredients = document.querySelector("#an-dutu-ingredients");
      category.value = "recette";
      category.dispatchEvent(new Event("change", { bubbles: true }));
      ingredients.value = "Contact personne@example.org";
      ingredients.dispatchEvent(new Event("input", { bubbles: true }));
      return /adresse e-mail/i.test(document.querySelector("#an-dutu-privacy-status")?.textContent || "");
    }));
    assert.equal(privacyWorks, true);

    await step("fermeture", () => page.evaluate(() => document.querySelector("#an-dutu-close").click()));
    const closed = await page.evaluate(() => {
      const modal = document.querySelector("#an-dutu-modal");
      const trigger = document.querySelector("#an-dutu-btn");
      return modal.getAttribute("aria-hidden") === "true" && trigger.getAttribute("aria-expanded") === "false";
    });
    assert.equal(closed, true);
    assert.deepEqual(pageErrors, [], "Aucune exception JavaScript ne doit survenir pendant le parcours.");
    console.log("An Dutu Chromium mobile smoke: OK (open, categories, timeline, search, reading progress, privacy, close).");
  } finally {
    clearTimeout(timeout);
    if (browser) await Promise.race([browser.close(), new Promise(resolve => setTimeout(resolve, 3000))]);
    server.kill("SIGTERM");
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
