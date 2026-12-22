/* Real Chromium mobile smoke test for An Dutu. */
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
  const timeout = setTimeout(() => { console.error("An Dutu browser smoke exceeded 180 seconds."); process.exit(1); }, 180000);
  const step = async (name, action) => {
    console.log("An Dutu browser step:", name);
    let timer;
    try {
      return await Promise.race([
        Promise.resolve().then(action),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error("Étape Chromium bloquée : " + name)), 45000);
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
    const scriptResponses = [];
    page.on("response", response => {
      if (/\.(?:js|html)(?:\?|$)/i.test(response.url())) {
        scriptResponses.push({ url: response.url(), status: response.status() });
      }
    });
    page.on("pageerror", error => pageErrors.push(error.message));
    page.on("dialog", async dialog => { console.log("An Dutu browser dialog:", dialog.type(), dialog.message()); await dialog.accept(); });
    page.on("console", message => { if (message.text().includes("AN_DUTU_") || message.text().includes("SONINKEGPT_TRACE")) console.log("An Dutu browser trace:", message.text()); });
    // UI smoke test only: keep corpus loading deterministic and avoid full lexicon parsing in Chromium.
    await page.addInitScript(() => {
      const nativeFetch = window.fetch.bind(window);
      window.__corpusFixtureCalls = [];
      window.fetch = (input, init) => {
        const requestUrl = typeof input === "string" ? input : input.url;
        const url = new URL(requestUrl, window.location.href);
        if (!/^\/(data|reports)\//.test(url.pathname)) return nativeFetch(input, init);
        window.__corpusFixtureCalls.push(url.pathname);
        let body = "";
        let contentType = "text/plain; charset=utf-8";
        if (url.pathname.endsWith("/lexique-soninke-fr-base.csv")) {
          body = "id;soninke;francais;categorie;source;statut;variantes;exemple_original;definition;definition_statut\nfixture-1;test;essai;test;fixture;valide_par_referent_linguistique;;;;";
          contentType = "text/csv; charset=utf-8";
        } else if (url.pathname.endsWith("/voice-memory.json")) {
          body = JSON.stringify({ model: "fixture", audio: [], references: [] });
          contentType = "application/json";
        } else if (url.pathname.endsWith("/non-soninke-forms.json")) {
          body = JSON.stringify({ excluded: [] });
          contentType = "application/json";
        }
        return Promise.resolve(new Response(body, { status: 200, headers: { "Content-Type": contentType } }));
      };
    });
    await step("navigation", () => page.goto(baseURL, { waitUntil: "commit", timeout: 15000 }));
    await step("initialisation des modules locaux", async () => {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("DOM.enable");
      const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
      const modal = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector: "#an-dutu-modal" });
      const htmlNode = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector: "html" });
      const attrs = htmlNode.nodeId
        ? await cdp.send("DOM.getAttributes", { nodeId: htmlNode.nodeId })
        : { attributes: [] };
      const attributeMap = Object.fromEntries(
        Array.from({ length: attrs.attributes.length / 2 }, (_, index) =>
          [attrs.attributes[index * 2], attrs.attributes[index * 2 + 1]])
      );
      const diagnostics = { modalNodeId: modal.nodeId, anDutuReady: attributeMap["data-an-dutu-ready"] || null, scriptResponses };
      console.log("An Dutu DOM diagnostics:", JSON.stringify(diagnostics));
      await cdp.detach();
      assert.notEqual(modal.nodeId, 0, "Le panneau An Dutu doit être présent dans le DOM : " + JSON.stringify(diagnostics));
      assert.equal(diagnostics.anDutuReady, "true", "Le module An Dutu doit avoir terminé son initialisation : " + JSON.stringify(diagnostics));
    });
    try {
      await step("interface interactive", async () => {
        const startup = {
          appReady: await page.locator("html").getAttribute("data-app-ready"),
          initStage: await page.locator("html").getAttribute("data-app-init-stage"),
          initError: await page.locator("html").getAttribute("data-app-init-error"),
          corpusReady: await page.locator("html").getAttribute("data-corpus-ready")
        };
        console.log("An Dutu interactive shell:", JSON.stringify(startup));
        assert.equal(startup.appReady, "true", "L'interface doit être prête avant le corpus : " + JSON.stringify(startup));
      });
    } catch (error) {
      const diagnostics = { scriptResponses: [...scriptResponses] };
      try {
        const cdp = await page.context().newCDPSession(page);
        await cdp.send("DOM.enable");
        const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
        for (const selector of ["#app", "#message-input", "#an-dutu-modal", "#an-dutu-btn"]) {
          const result = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector });
          diagnostics[selector] = result.nodeId;
        }
        await cdp.detach();
      } catch (cdpError) {
        diagnostics.cdpError = cdpError.message;
      }
      console.error("An Dutu startup diagnostics:", JSON.stringify({ diagnostics, pageErrors }, null, 2));
      throw error;
    }
    const initialState = await step("initialisation", () => page.evaluate(() => {
      console.info("AN_DUTU_EVAL_BEGIN");
      const initialized = Boolean(window.SoninkeAnDutu && document.querySelector("#an-dutu-modal") && document.querySelector("#an-dutu-btn"));
      console.info("AN_DUTU_EVAL_MARKUP", initialized);
      const categoryCount = document.querySelectorAll("#an-dutu-modal [data-an-dutu-category]").length;
      console.info("AN_DUTU_EVAL_CATEGORIES", categoryCount);
      const timelineCount = document.querySelectorAll("#an-dutu-timeline li").length;
      console.info("AN_DUTU_EVAL_TIMELINE", timelineCount);
      return { initialized, categoryCount, timelineCount };
    }));
    assert.equal(initialState.initialized, true, "Le module An Dutu doit être initialisé.");
    assert.equal(initialState.categoryCount, 4, "Les quatre catégories doivent être présentes.");
    assert.equal(initialState.timelineCount, 7, "Les sept étapes de la frise doivent être présentes.");

    const activation = await step("ouverture du menu mobile et activation An Dutu", async () => {
      const result = await page.evaluate(() => {
        const sidebar = document.querySelector("#sidebar");
        const overlay = document.querySelector("#sidebar-overlay");
        const trigger = document.querySelector("#an-dutu-btn");
        if (!sidebar || !trigger) {
          return { sidebar: Boolean(sidebar), trigger: Boolean(trigger), modalOpen: false };
        }
        sidebar.classList.add("open");
        if (overlay) overlay.classList.add("visible");
        document.body.style.overflow = "hidden";
        trigger.click();
        const modal = document.querySelector("#an-dutu-modal");
        return {
          sidebar: sidebar.classList.contains("open"),
          trigger: trigger.isConnected,
          modalOpen: Boolean(modal && modal.classList.contains("visible")
            && modal.getAttribute("aria-hidden") === "false"),
          modalDisplay: modal ? getComputedStyle(modal).display : "missing",
          expanded: trigger.getAttribute("aria-expanded"),
          active: trigger.classList.contains("active")
        };
      });
      console.log("An Dutu mobile activation:", JSON.stringify(result));
      assert.equal(result.sidebar, false, "L’ouverture d’An Dutu doit refermer le menu latéral mobile.");
      assert.equal(result.trigger, true, "Le bouton An Dutu doit exister.");
      assert.equal(result.modalOpen, true, "L’activation du bouton doit ouvrir An Dutu.");
      assert.equal(result.modalDisplay, "flex", "La fenêtre An Dutu doit être effectivement visible en CSS.");
      assert.equal(result.expanded, "true", "Le déclencheur doit annoncer le panneau ouvert.");
      assert.equal(result.active, true, "Le déclencheur An Dutu doit refléter l'état actif.");
      return result;
    });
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

    await step("enregistrement d’un brouillon local", async () => {
      await page.locator("#an-dutu-contribution-category").selectOption("recit");
      await page.locator("#an-dutu-contribution-title").fill("Test navigateur An Dutu");
      await page.locator("#an-dutu-contribution-story").fill("Témoignage de test conservé localement pour valider l’ajout d’un média.");
      await page.locator("#an-dutu-contribution-consent").check();
      await page.locator("#an-dutu-contribution-form button[type=submit]").click();
      await page.waitForFunction(() => document.querySelectorAll("#an-dutu-contribution-list [data-an-dutu-item]").length === 1,
        null, { timeout: 10000 });
    });
    const mediaRecordId = await page.locator("#an-dutu-contribution-list [data-an-dutu-item]").first().getAttribute("data-an-dutu-item");
    assert.ok(mediaRecordId, "Le brouillon local doit recevoir un identifiant stable.");

    await step("ajout d’une photo locale", async () => {
      const row = page.locator("#an-dutu-contribution-list [data-an-dutu-item]").first();
      await row.locator("[data-an-dutu-media-consent]").check();
      await row.locator("[data-an-dutu-media-file]").setInputFiles({
        name: "photo-test.png",
        mimeType: "image/png",
        buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lZ8AAAAASUVORK5CYII=", "base64")
      });
      await page.waitForFunction(id => {
        const row = [...document.querySelectorAll("#an-dutu-contribution-list [data-an-dutu-item]")]
          .find(item => item.dataset.anDutuItem === id);
        return row?.querySelector("[data-an-dutu-media-status]")?.textContent.includes("Média enregistré")
          && Boolean(row.querySelector("[data-an-dutu-media-preview] img"));
      }, mediaRecordId, { timeout: 10000 });
    });

    await step("protection contre le remplacement silencieux d’un média", async () => {
      const row = page.locator("#an-dutu-contribution-list [data-an-dutu-item]").first();
      await row.locator("[data-an-dutu-media-consent]").check();
      await row.locator("[data-an-dutu-media-file]").setInputFiles({
        name: "second-photo-test.png",
        mimeType: "image/png",
        buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lZ8AAAAASUVORK5CYII=", "base64")
      });
      await page.waitForFunction(id => {
        const row = [...document.querySelectorAll("#an-dutu-contribution-list [data-an-dutu-item]")]
          .find(item => item.dataset.anDutuItem === id);
        return row?.querySelector("[data-an-dutu-media-status]")?.textContent.includes("Supprimez-le avant")
          && row.querySelector("[data-an-dutu-media-preview] img");
      }, mediaRecordId, { timeout: 10000 });
    });

    await step("suppression de la photo locale", async () => {
      const row = page.locator("#an-dutu-contribution-list [data-an-dutu-item]").first();
      await row.locator("[data-an-dutu-media-remove]").click();
      await page.waitForFunction(id => {
        const row = [...document.querySelectorAll("#an-dutu-contribution-list [data-an-dutu-item]")]
          .find(item => item.dataset.anDutuItem === id);
        return row?.querySelector("[data-an-dutu-media-status]")?.textContent.includes("Média supprimé de cet appareil");
      }, mediaRecordId, { timeout: 10000 });
    });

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
