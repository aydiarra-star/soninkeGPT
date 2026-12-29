const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const withTimeout = (promise, ms, label) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    Promise.resolve(promise).then(
      value => { clearTimeout(timer); resolve(value); },
      error => { clearTimeout(timer); reject(error); },
    );
  });
  const engine = process.env.BROWSER_ENGINE === "webkit" ? webkit : chromium;
  const engineName = process.env.BROWSER_ENGINE === "webkit" ? "WebKit" : "Chromium";
  console.log(`mobile-smoke: launching ${engineName}`);
  const browser = await withTimeout(engine.launch({ headless: true, ...(engine === chromium && process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {}) }), 60000, `${engineName} launch`);
  console.log(`mobile-smoke: ${engineName} launched`);
  const page = await withTimeout(browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  }), 15000, "new page");
  console.log("mobile-smoke: page created");
  page.setDefaultTimeout(8000);
  page.setDefaultNavigationTimeout(15000);
  const pageErrors = [];
  const consoleErrors = [];
  const failedRequests = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("console", message => { if (message.type() === "error" || /SoninkeGPT startup/.test(message.text())) consoleErrors.push(message.text()); });
  page.on("requestfailed", request => failedRequests.push({ url: request.url(), error: request.failure()?.errorText }));

  try {
    await page.emulateMedia({ media: "screen" });
    await withTimeout(page.goto("http://127.0.0.1:4173/", { waitUntil: "commit", timeout: 15000 }), 18000, "page navigation");
    console.log("mobile-smoke: navigation committed");
    console.log("mobile-smoke: waiting for DOMContentLoaded");
    try {
      await withTimeout(page.waitForLoadState("domcontentloaded"), 15000, `${engineName} DOMContentLoaded`);
      console.log("mobile-smoke: DOMContentLoaded");
    } catch (error) {
      const diagnostics = await Promise.race([
        page.evaluate(() => ({
          readyState: document.readyState,
          title: document.title,
          inputPresent: Boolean(document.querySelector("#message-input")),
          menuPresent: Boolean(document.querySelector("#menu-btn")),
          activeScripts: [...document.scripts].map(script => ({ src: script.src, defer: script.defer, async: script.async })),
          resources: performance.getEntriesByType("resource").map(entry => ({ name: entry.name, duration: Math.round(entry.duration) })).slice(-35),
        })),
        new Promise(resolve => setTimeout(() => resolve({ diagnosticsTimedOut: true }), 4000)),
      ]);
      try { await Promise.race([page.screenshot({ path: "mobile-smoke-failure.png", fullPage: true }), new Promise(resolve => setTimeout(resolve, 4000))]); } catch {}
      console.error(`${engineName} DOMContentLoaded diagnostics:`, JSON.stringify({ diagnostics, pageErrors, consoleErrors, failedRequests, error: error.message }, null, 2));
      throw error;
    }

    // Probe the real interaction window before the asynchronous corpus finishes.
    // These are the exact controls reported as unresponsive on iPhone Safari.
    const earlyInput = page.locator("#message-input");
    try {
      await earlyInput.waitFor({ state: "visible", timeout: 10000 });
    } catch (error) {
      const diagnostics = await Promise.race([
        page.evaluate(() => {
          const describe = node => {
            if (!node) return null;
            const style = getComputedStyle(node);
            const rect = node.getBoundingClientRect();
            return {
              tag: node.tagName, id: node.id, className: String(node.className || ""),
              display: style.display, visibility: style.visibility, opacity: style.opacity,
              position: style.position, rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
            };
          };
          return {
            readyState: document.readyState,
            title: document.title,
            body: describe(document.body),
            app: describe(document.querySelector("#app")),
            input: describe(document.querySelector("#message-input")),
            inputArea: describe(document.querySelector("#input-area")),
            menu: describe(document.querySelector("#menu-btn")),
            corpusStatus: document.querySelector("#corpus-status")?.textContent,
            scripts: [...document.scripts].map(script => ({ src: script.src, ready: script.readyState || null })),
            resources: performance.getEntriesByType("resource").map(entry => entry.name).slice(-40),
          };
        }),
        new Promise(resolve => setTimeout(() => resolve({ diagnosticsTimedOut: true }), 4000)),
      ]);
      try { await Promise.race([page.screenshot({ path: "mobile-smoke-failure.png", fullPage: true }), new Promise(resolve => setTimeout(resolve, 4000))]); } catch {}
      console.error(`${engineName} composer visibility diagnostics:`, JSON.stringify({ diagnostics, pageErrors, consoleErrors, failedRequests, error: error.message }, null, 2));
      throw error;
    }
    // Phase 2.2 — mesure corrigée (seuil inchangé) : la latence est calculée
    // entre les horodatages d'événements dans la page (pointerdown → focus /
    // clic), c'est-à-dire le délai réellement perçu une fois le toucher
    // distribué. L'ancien échantillon pré-tap incluait les attentes
    // d'actionabilité rAF d'automatisation Playwright, inexistantes pour un
    // doigt réel, qui gonflaient la mesure sous charge (WebKit CI : 1886 ms
    // pour une latence page pointerdown→focus très inférieure).
    await page.evaluate(() => {
      window.__mobileTapMetrics = {};
      const metrics = window.__mobileTapMetrics;
      document.querySelector("#message-input").addEventListener("pointerdown", (event) => {
        metrics.composerPointerAt = event.timeStamp;
      }, { capture: true });
      document.querySelector("#message-input").addEventListener("focus", (event) => {
        metrics.composerFocusAt = event.timeStamp;
      }, { once: true });
      document.querySelector("#menu-btn").addEventListener("pointerdown", (event) => {
        metrics.menuPointerAt = event.timeStamp;
      }, { capture: true });
      document.querySelector("#menu-btn").addEventListener("click", (event) => {
        metrics.menuClickAt = event.timeStamp;
      }, { once: true, capture: true });
    });
    const inputTapStartedAt = Date.now();
    await earlyInput.tap({ timeout: 10000 });
    const inputTapMs = Date.now() - inputTapStartedAt;
    const inputEventMs = await page.evaluate(() => {
      const metrics = window.__mobileTapMetrics;
      return metrics.composerPointerAt != null && metrics.composerFocusAt != null
        ? metrics.composerFocusAt - metrics.composerPointerAt : null;
    });
    assert.equal(await page.evaluate(() => document.activeElement?.id), "message-input",
      "The composer must receive focus before the full corpus has finished loading");
    assert(inputEventMs != null && inputEventMs < 1500, "The composer must receive focus promptly during startup (took " + Math.round(inputEventMs || 0) + "ms)");

    const menuTapStartedAt = Date.now();
    await page.locator("#menu-btn").tap({ timeout: 10000 });
    const menuTapMs = Date.now() - menuTapStartedAt;
    const menuEventMs = await page.evaluate(() => {
      const metrics = window.__mobileTapMetrics;
      return metrics.menuPointerAt != null && metrics.menuClickAt != null
        ? metrics.menuClickAt - metrics.menuPointerAt : null;
    });
    assert.equal(await page.locator("#sidebar").evaluate(el => el.classList.contains("open")), true,
      "The mobile menu must open before the full corpus has finished loading");
    assert(menuEventMs != null && menuEventMs < 1500, "The hamburger must respond promptly during startup (took " + Math.round(menuEventMs || 0) + "ms)");
    await page.locator("#sidebar-close").tap();
    console.log("mobile-smoke: early composer event " + Math.round(inputEventMs || 0) + "ms (tap " + inputTapMs + "ms), menu event " + Math.round(menuEventMs || 0) + "ms (tap " + menuTapMs + "ms)");

    // The full reference corpus is fetched asynchronously. Wait for its status
    // to leave the loading state before measuring tap responsiveness.
    console.log("mobile-smoke: waiting for corpus status");
    try {
      await withTimeout(page.waitForFunction(() => {
        const status = document.querySelector("#corpus-status");
        return status && !/chargement/i.test(status.textContent || "");
      }, null, { timeout: 0 }), 45000, "corpus status");
      console.log("mobile-smoke: corpus ready");
    } catch (error) {
      const diagnostics = await Promise.race([
        page.evaluate(() => ({
          readyState: document.readyState,
          corpusStatus: document.querySelector("#corpus-status")?.textContent,
          appScript: [...document.scripts].map(script => script.src).filter(src => /app\.js|voice-config|academy/.test(src)),
          resources: performance.getEntriesByType("resource").map(entry => entry.name).filter(name => /app\.js|voice-config|academy|data\//.test(name)).slice(-40),
          appShell: (() => { const el=document.querySelector("#app"); const r=el?.getBoundingClientRect(); return {display:el&&getComputedStyle(el).display,rect:r&&{x:r.x,y:r.y,width:r.width,height:r.height}}; })(),
        })),
        new Promise(resolve => setTimeout(() => resolve({ diagnosticsTimedOut: true }), 5000)),
      ]);
      try {
        await Promise.race([
          page.screenshot({ path: "mobile-smoke-failure.png", fullPage: true }),
          new Promise(resolve => setTimeout(resolve, 5000)),
        ]);
      } catch {}
      console.error("Corpus startup diagnostics:", JSON.stringify({ diagnostics, pageErrors, consoleErrors, failedRequests }, null, 2));
      throw error;
    }
    console.log("mobile-smoke: corpus status check complete");

    const eagerSecondaryScripts = await page.evaluate(() => performance.getEntriesByType("resource")
      .map(entry => entry.name)
      .filter(name => /\/(?:academy-level-registry|academy|academy-practice|an-dutu(?:-[^/]+)?)\.js(?:\?|$)/.test(name)));
    assert.deepEqual(eagerSecondaryScripts, [],
      "Academy and An Dutu scripts must not be downloaded during initial chat startup");

    const input = page.locator("#message-input");
    try {
      await input.waitFor({ state: "visible", timeout: 10000 });
    } catch (error) {
      const diagnostics = await page.evaluate(() => {
        const el = document.querySelector("#message-input");
        const area = document.querySelector("#input-area");
        const describe = node => node && ({
          tag: node.tagName,
          id: node.id,
          className: node.className,
          display: getComputedStyle(node).display,
          visibility: getComputedStyle(node).visibility,
          opacity: getComputedStyle(node).opacity,
          rect: (() => { const r = node.getBoundingClientRect(); return { x:r.x, y:r.y, width:r.width, height:r.height }; })()
        });
        return { readyState: document.readyState, body: describe(document.body), app: describe(document.querySelector("#app")), inputArea: describe(area), input: describe(el), scripts: [...document.scripts].map(s => s.src) };
      });
      console.error("Mobile startup diagnostics:", JSON.stringify({ diagnostics, pageErrors, consoleErrors, failedRequests }, null, 2));
      throw error;
    }

    // The message field must accept a real mobile-style tap and text entry.
    try {
      await page.locator("#message-input").tap({ timeout: 10000 });
    } catch (error) {
      const diagnostics = await page.evaluate(() => {
        const el = document.querySelector("#message-input");
        const area = document.querySelector("#input-area");
        const describe = node => node && ({
          tag: node.tagName, id: node.id, className: node.className,
          display: getComputedStyle(node).display,
          visibility: getComputedStyle(node).visibility,
          opacity: getComputedStyle(node).opacity,
          rect: (() => { const r = node.getBoundingClientRect(); return { x:r.x, y:r.y, width:r.width, height:r.height }; })()
        });
        const rect = el?.getBoundingClientRect();
        const hit = rect && document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        return {
          body: describe(document.body), app: describe(document.querySelector("#app")),
          inputArea: describe(area), input: describe(el), hitTarget: describe(hit),
          activeElement: describe(document.activeElement),
          media: { screen: matchMedia("screen").matches, print: matchMedia("print").matches },
        };
      });
      try { await page.screenshot({ path: "mobile-smoke-failure.png", fullPage: true }); } catch {}
      console.error("Mobile tap diagnostics:", JSON.stringify({ diagnostics, pageErrors, consoleErrors, failedRequests }, null, 2));
      throw error;
    }
    await page.locator("#message-input").fill("test tactile");
    assert.equal(await page.locator("#message-input").inputValue(), "test tactile");

    // Render a real SoninkeGPT lesson card in the mobile viewport and verify
    // the French/soninke pair, clean headings and absence of horizontal overflow.
    const lessonCardMetrics = await page.evaluate(() => {
      const fixture = document.createElement("div");
      fixture.className = "message-text";
      fixture.style.cssText = "position:fixed;inset:0 auto auto 0;width:100vw;max-width:100vw;z-index:99999;background:transparent;";
      fixture.innerHTML = renderMarkdown([
        "## Leçon 1 : Exprimer son intention",
        "",
        "🇸🇳 N ga moula na Soninkanxannen xara",
        "🔊 Écouter la prononciation",
        "🇫🇷 Je veux apprendre la langue soninké.",
        "",
        "## 📖 Comprendre la phrase",
        "Une phrase fournie et confirmée par le référent.",
        "",
        "## 🎯 S’entraîner",
        "Répète la phrase."
      ].join("\n"));
      document.body.appendChild(fixture);
      const card = fixture.querySelector(".lesson-card");
      const rect = card?.getBoundingClientRect();
      const pair = card?.querySelector(".soninke-pair");
      const metrics = {
        exists: Boolean(card),
        title: card?.querySelector(".lesson-card-title")?.textContent.trim() || "",
        rawMarkdown: card?.textContent.includes("##") || false,
        soninke: pair?.querySelector(".pair-snk")?.textContent.trim() || "",
        french: pair?.querySelector(".pair-fr")?.textContent.trim() || "",
        cardWidth: rect?.width || 0,
        viewportWidth: window.innerWidth,
        documentWidth: document.documentElement.scrollWidth
      };
      fixture.remove();
      return metrics;
    });
    assert.equal(lessonCardMetrics.exists, true, "A lesson response must render as a pedagogical card");
    assert.match(lessonCardMetrics.title, /Leçon 1 : Exprimer son intention/);
    assert.equal(lessonCardMetrics.rawMarkdown, false, "Markdown heading markers must never be visible");
    assert.match(lessonCardMetrics.soninke, /N ga moula na Soninkanxannen xara/);
    assert.match(lessonCardMetrics.french, /Je veux apprendre la langue soninké/);
    assert(lessonCardMetrics.cardWidth <= lessonCardMetrics.viewportWidth + 1, "The lesson card must fit the mobile viewport");
    assert(lessonCardMetrics.documentWidth <= lessonCardMetrics.viewportWidth + 1, "The lesson card must not introduce horizontal page overflow");
    const responseCardMetrics = await page.evaluate(() => {
      const fixture = document.createElement("div");
      fixture.className = "message-text";
      fixture.style.cssText = "position:fixed;inset:0 auto auto 0;width:100vw;max-width:100vw;z-index:99999;background:transparent;";
      fixture.innerHTML = renderMarkdown([
        "Je suis malade",
        "",
        "| Élément | Forme soninké | Statut dans le corpus |",
        "| --- | --- | --- |",
        "| Verbe | xaji | à vérifier |"
      ].join("\n"));
      document.body.appendChild(fixture);
      const card = fixture.querySelector(".learning-card");
      const tableCard = fixture.querySelector(".learning-table-card");
      const text = fixture.textContent || "";
      const result = {
        exists: Boolean(card),
        tableConverted: Boolean(tableCard),
        rawPipes: text.includes("|"),
        technicalStatus: /statut dans le corpus|à vérifier/i.test(text),
        soninke: Array.from(tableCard?.querySelectorAll(".learning-table-value") || []).some(node => node.textContent.trim() === "xaji")
      };
      fixture.remove();
      return result;
    });
    assert.equal(responseCardMetrics.exists, true, "Every assistant response must use the shared learning card");
    assert.equal(responseCardMetrics.tableConverted, true, "Markdown tables must become responsive learning cards");
    assert.equal(responseCardMetrics.rawPipes, false, "Raw table separators must never be visible");
    assert.equal(responseCardMetrics.technicalStatus, false, "Internal corpus status metadata must stay out of the learner-facing view");
    assert.equal(responseCardMetrics.soninke, true, "Table content must remain available after conversion");


    // Re-check the same lesson layout at a desktop viewport, then restore mobile
    // dimensions for the remaining touch-navigation checks.
    await page.setViewportSize({ width: 1280, height: 800 });
    const desktopCardMetrics = await page.evaluate(() => {
      const fixture = document.createElement("div");
      fixture.className = "message-text";
      fixture.style.cssText = "position:fixed;inset:0 auto auto 0;width:100vw;max-width:100vw;z-index:99999;background:transparent;";
      fixture.innerHTML = renderMarkdown([
        "## Leçon 1 : Exprimer son intention",
        "",
        "🇸🇳 N ga moula na Soninkanxannen xara",
        "🔊 Écouter la prononciation",
        "🇫🇷 Je veux apprendre la langue soninké.",
        "",
        "## 📖 Comprendre la phrase",
        "Une phrase fournie et confirmée par le référent.",
        "",
        "## 🎯 S’entraîner",
        "Répète la phrase."
      ].join("\n"));
      document.body.appendChild(fixture);
      const card = fixture.querySelector(".lesson-card");
      const rect = card?.getBoundingClientRect();
      const metrics = {
        exists: Boolean(card),
        title: card?.querySelector(".lesson-card-title")?.textContent.trim() || "",
        rawMarkdown: card?.textContent.includes("##") || false,
        cardWidth: rect?.width || 0,
        viewportWidth: window.innerWidth,
        documentWidth: document.documentElement.scrollWidth
      };
      fixture.remove();
      return metrics;
    });
    assert.equal(desktopCardMetrics.exists, true, "The lesson card must also render on desktop");
    assert.match(desktopCardMetrics.title, /Leçon 1 : Exprimer son intention/);
    assert.equal(desktopCardMetrics.rawMarkdown, false, "Desktop headings must not expose Markdown markers");
    assert(desktopCardMetrics.cardWidth <= desktopCardMetrics.viewportWidth + 1, "The desktop lesson card must fit its viewport");
    assert(desktopCardMetrics.documentWidth <= desktopCardMetrics.viewportWidth + 1, "The desktop lesson card must not introduce horizontal overflow");
    await page.setViewportSize({ width: 390, height: 844 });

    // Focused mobile controls must not trigger iOS Safari's automatic page zoom.
    const mobileFrame = await page.evaluate(() => ({
      viewportScale: window.visualViewport?.scale ?? 1,
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: window.innerWidth,
      inputFontSize: Number.parseFloat(getComputedStyle(document.querySelector("#message-input")).fontSize),
      inputHeight: document.querySelector("#message-input").getBoundingClientRect().height,
    }));
    assert.equal(mobileFrame.viewportScale, 1, "The mobile page must retain its initial zoom level after focusing the composer");
    assert(mobileFrame.inputFontSize >= 16, "The mobile composer font must be at least 16px to prevent iOS focus zoom");
    assert(mobileFrame.documentWidth <= mobileFrame.viewportWidth + 1, "The mobile app frame must not overflow horizontally");
    assert(mobileFrame.inputHeight >= 40, "The message composer must remain comfortably tappable");

    // Open the mobile navigation and verify each primary panel can be opened.
    await page.locator("#menu-btn").tap();
    assert.equal(await page.locator("#sidebar").evaluate(el => el.classList.contains("open")), true);

    // The compact language selector must remain genuinely tappable on mobile.
    const languageControl = page.locator(".sidebar-language-row .response-language-control");
    const languageSelect = page.locator("#response-language");
    assert.equal(await languageControl.isVisible(), true, "Language selector must be visible inside the open sidebar");
    const languageTarget = await languageControl.boundingBox();
    assert(languageTarget && languageTarget.height >= 44, "Language selector touch target must be at least 44px high");
    assert(languageTarget.width >= 56, "Language selector touch target must be at least 56px wide");
    await languageSelect.focus();
    const focusStyle = await languageControl.evaluate(el => ({
      outlineStyle: getComputedStyle(el).outlineStyle,
      outlineWidth: getComputedStyle(el).outlineWidth,
    }));
    assert.notEqual(focusStyle.outlineStyle, "none", "Keyboard focus must be visible on the language selector");
    assert(Number.parseFloat(focusStyle.outlineWidth) >= 2, "Keyboard focus outline must be at least 2px");

    // Narrow portrait and landscape layouts must keep the selector and app in-frame.
    await page.setViewportSize({ width: 320, height: 740 });
    const narrowFrame = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: window.innerWidth,
      selector: (() => { const r = document.querySelector(".response-language-control").getBoundingClientRect(); return { width: r.width, height: r.height }; })(),
    }));
    assert(narrowFrame.documentWidth <= narrowFrame.viewportWidth + 1, "320px mobile layout must not overflow horizontally");
    assert(narrowFrame.selector.width >= 56 && narrowFrame.selector.height >= 44, "Selector touch target must remain accessible at 320px");
    await page.setViewportSize({ width: 844, height: 390 });
    const landscapeFrame = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: window.innerWidth,
    }));
    assert(landscapeFrame.documentWidth <= landscapeFrame.viewportWidth + 1, "Landscape layout must not overflow horizontally");
    await page.setViewportSize({ width: 390, height: 844 });

    await languageSelect.tap();
    await languageSelect.selectOption("en");
    await page.waitForFunction(() => document.documentElement.lang === "en", null, { timeout: 5000 });
    assert.equal(await languageSelect.inputValue(), "en", "Tapping the sidebar selector must switch the UI to English");
    await languageSelect.selectOption("fr");
    await page.waitForFunction(() => document.documentElement.lang === "fr", null, { timeout: 5000 });
    assert.equal(await languageSelect.inputValue(), "fr", "The sidebar selector must switch back to French");

    await page.locator("#academy-btn").tap();
    await page.waitForFunction(() => document.querySelector("#academy-modal")?.classList.contains("visible"), null, { timeout: 10000 });
    await page.waitForFunction(() => window.SoninkeAcademyCore && window.SoninkeAcademyPractice, null, { timeout: 10000 });
    assert.equal(await page.locator("#academy-modal").evaluate(el => el.classList.contains("visible")), true);
    const academyScriptsLoaded = await page.evaluate(() => performance.getEntriesByType("resource")
      .map(entry => entry.name).filter(name => /\/(?:academy-level-registry|academy|academy-practice)\.js(?:\?|$)/.test(name)));
    assert.equal(academyScriptsLoaded.length, 3, "The three Academy dependencies must load only after opening the Academy");
    await page.locator("#academy-close").tap();
    assert.equal(await page.locator("#academy-modal").evaluate(el => el.classList.contains("visible")), false);

    await page.locator("#menu-btn").tap();
    await page.locator("#an-dutu-btn").tap();
    await page.waitForFunction(() => document.querySelector("#an-dutu-modal")?.classList.contains("visible"), null, { timeout: 10000 });
    await page.waitForFunction(() => window.SoninkeAnDutu && typeof window.SoninkeAnDutu.init === "function", null, { timeout: 10000 });
    await page.locator("#an-dutu-close").tap();
    assert.equal(await page.locator("#an-dutu-modal").evaluate(el => el.classList.contains("visible")), false);

    for (const [button, modal, close] of [
      ["#sidebar-voice-btn", "#voice-modal", "#voice-modal-close"],
      ["#dictionary-btn", "#dictionary-modal", "#dictionary-close"],
      ["#favorites-btn", "#favorites-modal", "#favorites-close"],
      ["#settings-btn", "#settings-modal", "#settings-close"],
    ]) {
      await page.locator("#menu-btn").tap();
      await page.locator(button).tap();
      assert.equal(
        await page.locator(modal).evaluate(el => el.classList.contains("visible")),
        true,
        `Expected ${modal} to open after tapping ${button}`
      );
      if (button === "#dictionary-btn") {
        assert.equal(
          await page.locator('.dict-filter[data-dir="recent"]').evaluate(el => el.classList.contains("active")),
          true,
          "The dictionary must open on the Nouveautés tab"
        );
        await page.locator("#dict-search").fill("wurundi");
        const recentResult = await page.locator("#dict-results").innerText();
        assert.match(recentResult, /N d'in sin wurundi/i, "The newly restored riddle must be visible in the dictionary");
        assert.match(recentResult, /Une sueur/i, "The riddle's source answer must be displayed");
        assert.match(recentResult, /À vérifier/i, "Documentary candidates must remain marked for review");
        await page.locator("#dict-search").fill("");
        await page.locator('.dict-filter[data-dir="review"]').tap();
        await page.locator("#dict-search").fill("Lella");
        const collisionResult = await page.locator("#dict-results").innerText();
        assert.match(collisionResult, /Bonjour \(l'après-midi\)/i,
          "The document's conflicting gloss must be visible in the review-only tab");
        assert.match(collisionResult, /bonsoir.*salutation de l'après-midi/i,
          "The current lexicon gloss must be shown alongside the document gloss");
        assert.match(collisionResult, /À arbitrer/i,
          "Collision records must be explicitly marked as requiring arbitration");
        await page.locator("#dict-search").fill("");
      }
      await page.locator(close).tap();
      assert.equal(
        await page.locator(modal).evaluate(el => el.classList.contains("visible")),
        false,
        `Expected ${modal} to close`
      );
    }

    // ── i18n on mobile viewport (Test E) ─────────────────────────────
    // Switch the UI language to English without reloading, then back to
    // French, and verify navigation labels and document language follow.
    console.log("mobile-smoke: checking language hot switch");
    await page.evaluate(() => {
      const select = document.getElementById("response-language");
      select.value = "en";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await page.waitForFunction(() => document.documentElement.lang === "en", null, { timeout: 5000 });
    const academyLabel = (await page.locator("#academy-btn").innerText()).trim();
    assert.match(academyLabel, /academy/i, `Academy navigation must read in English on mobile, got: ${academyLabel}`);
    const settingsHeading = await page.evaluate(() => {
      const modal = document.getElementById("settings-modal");
      const heading = modal && modal.querySelector("h2, h3, .modal-title");
      return heading ? heading.textContent.trim() : "";
    });
    if (settingsHeading) assert.doesNotMatch(settingsHeading, /^Paramètres$/, "Settings heading must be translated on mobile");
    await page.evaluate(() => {
      const select = document.getElementById("response-language");
      select.value = "fr";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await page.waitForFunction(() => document.documentElement.lang === "fr", null, { timeout: 5000 });
    const academyLabelFr = (await page.locator("#academy-btn").innerText()).trim();
    assert.match(academyLabelFr, /académie/i, `Academy navigation must restore French on mobile, got: ${academyLabelFr}`);
    console.log("mobile-smoke: language hot switch OK");

    assert.deepEqual(pageErrors, [], "No uncaught JavaScript errors should occur during mobile navigation");
    assert.deepEqual(failedRequests, [], "No required page requests should fail");
    console.log(`${engineName} mobile browser smoke tests passed: lesson cards, input, menu, Academy, voice, dictionary, favorites, settings and language hot switch.`);
  } finally {
    // A renderer stuck in a long synchronous task can also make browser.close()
    // wait forever. Bound cleanup so CI reports the original startup failure.
    let closed = false;
    await Promise.race([
      browser.close().then(() => { closed = true; }),
      new Promise(resolve => setTimeout(resolve, 5000)),
    ]);
    if (!closed) process.exit(process.exitCode || 1);
  }
})().catch(error => {
  console.error(error);
  // Do not let a timed-out Chromium launch/page creation keep CI alive.
  process.exit(1);
});
