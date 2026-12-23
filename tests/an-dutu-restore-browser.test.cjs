const { chromium } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {})
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    serviceWorkers: "block"
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const pageErrors = [];
  const consoleErrors = [];
  const scriptResponses = [];
  const failedRequests = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("requestfailed", request => failedRequests.push({ url: request.url(), error: request.failure()?.errorText || "" }));
  page.on("response", response => {
    try {
      if (new URL(response.url()).pathname.endsWith(".js")) scriptResponses.push({ url: response.url(), status: response.status() });
    } catch {}
  });

  try {
    // Isoler le test de restauration des grands corpus : il vérifie les vrais
    // modules An Dutu sans bloquer le thread sur l'indexation lexicale complète.
    // Le moteur principal charge et indexe le corpus complet ; ce test cible
    // exclusivement An Dutu. Un petit adaptateur remplace uniquement le
    // branchement global du menu, sans remplacer le vrai module An Dutu.
    await page.route("**/app.js*", route => route.fulfill({
      status: 200,
      contentType: "application/javascript; charset=utf-8",
      body: `
        document.addEventListener("DOMContentLoaded", () => {
          if (!window.SoninkeAnDutu || (!document.querySelector("#an-dutu-import-file") && !window.SoninkeAnDutu.init(document))) {
            throw new Error("An Dutu runtime could not initialize its real DOM form.");
          }
          const menu = document.querySelector("#menu-btn");
          const sidebar = document.querySelector("#sidebar");
          const openButton = document.querySelector("#an-dutu-btn");
          const modal = document.querySelector("#an-dutu-modal");
          if (menu && sidebar) menu.addEventListener("click", () => sidebar.classList.add("open"));
          if (openButton && modal) openButton.addEventListener("click", () => {
            modal.classList.add("visible");
            modal.setAttribute("aria-hidden", "false");
          });
        });
      `
    }));
    await page.route("**/data/**", async route => {
      const url = new URL(route.request().url());
      let body = "";
      let contentType = "text/plain; charset=utf-8";
      if (url.pathname.endsWith("/lexique-soninke-fr-base.csv")) {
        body = ["id;soninke;francais;categorie;source;statut;variantes;exemple_original;definition;definition_statut", "fixture-1;test;essai;test;fixture;valide_par_referent_linguistique;;;;"].join("\n");
        contentType = "text/csv; charset=utf-8";
      } else if (url.pathname.endsWith("/voice-memory.json")) {
        body = JSON.stringify({ model: "fixture", audio: [], references: [] });
        contentType = "application/json";
      } else if (url.pathname.endsWith("/non-soninke-forms.json")) {
        body = JSON.stringify({ excluded: [] });
        contentType = "application/json";
      }
      await route.fulfill({ status: 200, contentType, body });
    });
    await page.route("**/reports/**", route => route.fulfill({
      status: 200, contentType: "application/json", body: JSON.stringify({ reports: [] })
    }));
    await page.goto("http://127.0.0.1:4173/", { waitUntil: "domcontentloaded", timeout: 15000 });
    try {
      await page.waitForFunction(() =>
        window.SoninkeAnDutu && typeof window.SoninkeAnDutu.init === "function"
      , null, { timeout: 20000 });
    } catch (error) {
      const diagnostics = await Promise.race([
        page.evaluate(() => ({
          readyState: document.readyState,
          scripts: [...document.scripts].map(script => ({ src: script.src, defer: script.defer, type: script.type })),
          title: document.title,
          menuPresent: Boolean(document.querySelector("#menu-btn")),
          runtimeType: typeof window.SoninkeAnDutu
        })),
        new Promise(resolve => setTimeout(() => resolve({ unavailable: "main thread did not answer diagnostic evaluation within 3s" }), 3000))
      ]);
      throw new Error(`An Dutu runtime did not load. Diagnostics: ${JSON.stringify(diagnostics)}. Script responses: ${JSON.stringify(scriptResponses)}. Failed requests: ${JSON.stringify(failedRequests)}. Console errors: ${JSON.stringify(consoleErrors)}. Page errors: ${JSON.stringify(pageErrors)}. ${error.message}`);
    }
    await page.locator("#menu-btn").waitFor({ state: "visible", timeout: 15000 });

    await page.locator("#menu-btn").tap();
    await page.locator("#an-dutu-btn").tap();
    const modal = page.locator("#an-dutu-modal");
    await modal.waitFor({ state: "visible" });
    assert.equal(await modal.getAttribute("aria-hidden"), "false");
    await page.locator("#an-dutu-contribution").waitFor({ state: "attached" });
    await page.locator("#an-dutu-import-file").waitFor({ state: "attached" });
    assert.equal(await page.locator("#an-dutu-contribution h4").textContent(), "Transmettre une mémoire");

    const modalBounds = await modal.boundingBox();
    assert(modalBounds && modalBounds.width <= 390, "An Dutu restore dialog must fit a 390px mobile viewport.");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true,
      "The restore flow must not introduce horizontal overflow on mobile.");
    const backup = {
      format: "soninkegpt-an-dutu-local-v1",
      exportedAt: "2026-12-22T00:00:00.000Z",
      contributions: [{
        id: "browser-restore-record",
        category: "recette",
        title: "Restauration navigateur",
        story: "Souvenir familial détaillé utilisé pour vérifier la restauration locale dans un véritable navigateur Chromium.",
        place: "Gidimaxa",
        period: "Test navigateur",
        consent: true,
        publicationConsent: false,
        ingredients: "Mil, eau et sel",
        preparation: "Cuire doucement puis servir.",
        createdAt: "2026-12-22T00:00:00.000Z"
      }]
    };
    const restoreFile = {
      name: "an-dutu-browser-restore.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(backup))
    };
    const restoreInput = page.locator("#an-dutu-import-file");
    await restoreInput.waitFor({ state: "attached" });

    await page.evaluate(() => {
      window.__anDutuConfirmMessages = [];
      window.confirm = message => {
        window.__anDutuConfirmMessages.push(String(message));
        return window.__anDutuConfirmMessages.length > 1;
      };
    });
    await restoreInput.setInputFiles(restoreFile);
    await page.waitForFunction(() =>
      document.querySelector("#an-dutu-import-status")?.textContent.includes("Restauration annulée"),
      { timeout: 15000 }
    );
    const cancelDialogMessage = await page.evaluate(() => window.__anDutuConfirmMessages[0] || "");
    assert.match(cancelDialogMessage, /Aperçu de la sauvegarde JSON/);
    assert.match(cancelDialogMessage, /1 nouvelle/);
    assert.ok(cancelDialogMessage.split(/\r?\n/).some(line => line.includes("1 nouvelle")), "L’aperçu doit afficher les lignes séparément.");
    assert.equal(
      await page.evaluate(() => localStorage.getItem("soninkegpt.anDutu.contributions.v1")),
      null,
      "Annuler la restauration ne doit écrire aucune fiche."
    );

    await restoreInput.setInputFiles({
      name: "an-dutu-invalid-backup.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify({ format: "format-inconnu", contributions: [] }))
    });
    await page.waitForFunction(() =>
      document.querySelector("#an-dutu-import-status")?.textContent.includes("sauvegarde An Dutu reconnue")
    );
    assert.equal(
      await page.evaluate(() => localStorage.getItem("soninkegpt.anDutu.contributions.v1")),
      null,
      "Une sauvegarde d’un format inconnu ne doit écrire aucune fiche."
    );

    await restoreInput.setInputFiles({
      name: "an-dutu-browser-restore-confirm.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(backup))
    });
    try {
      await page.waitForFunction(() => {
        const status = document.querySelector("#an-dutu-import-status")?.textContent || "";
        return status.length > 0 && !status.includes("Aperçu de la sauvegarde JSON");
      }, null, { timeout: 15000 });
    } catch (error) {
      const diagnostics = await page.evaluate(() => ({
        status: document.querySelector("#an-dutu-import-status")?.textContent || "",
        confirmMessages: window.__anDutuConfirmMessages || [],
        fileValue: document.querySelector("#an-dutu-import-file")?.value || "",
        records: localStorage.getItem("soninkegpt.anDutu.contributions.v1")
      }));
      console.log("An Dutu restore confirmation diagnostics:", JSON.stringify(diagnostics));
      throw error;
    }
    const restoreStatus = await page.locator("#an-dutu-import-status").innerText();
    console.log("An Dutu restore confirmation status:", restoreStatus);
    assert.match(restoreStatus, /1 brouillon\(s\) restauré\(s\)/, "The confirmed JSON restore must add exactly one local draft.");
    const confirmDialogMessage = await page.evaluate(() => window.__anDutuConfirmMessages[1] || "");
    assert.match(confirmDialogMessage, /Aperçu de la sauvegarde JSON/);

    const restoredRecords = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("soninkegpt.anDutu.contributions.v1") || "[]")
    );
    assert.equal(restoredRecords.length, 1);
    assert.equal(restoredRecords[0].id, "browser-restore-record");
    assert.equal(restoredRecords[0].status, "brouillon-local");
    assert.equal(restoredRecords[0].editorialReview, "a-verifier");
    assert.equal(restoredRecords[0].publicationAuthorized, false);
    assert.equal(restoredRecords[0].publicationConsent, false);
    assert.match(await page.locator("#an-dutu-contribution-list").innerText(), /Restauration navigateur/);
    assert.deepEqual(pageErrors, [], "The browser restore flow must not produce uncaught JavaScript errors.");
    console.log("An Dutu Chromium restore test passed: mobile preview, cancel without writes, confirm local draft only.");
  } catch (error) {
    try { await page.screenshot({ path: "an-dutu-restore-browser-failure.png", fullPage: true }); } catch {}
    throw error;
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
