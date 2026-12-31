/* SoninkeGPT — chargement à la demande des modules secondaires.
 * L'interface de chat reste disponible sans attendre l'Académie ni An Dutu.
 * Les dépendances de chaque module sont chargées dans leur ordre historique.
 */
(function () {
  "use strict";

  const scriptPromises = new Map();

  function loadScript(src) {
    if (scriptPromises.has(src)) return scriptPromises.get(src);
    const promise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = false;
      script.onload = () => resolve();
      script.onerror = () => {
        script.remove();
        scriptPromises.delete(src);
        reject(new Error("Impossible de charger " + src));
      };
      document.head.appendChild(script);
    });
    scriptPromises.set(src, promise);
    return promise;
  }

  async function loadInOrder(sources) {
    for (const src of sources) await loadScript(src);
  }

  function attachLazyFeature(buttonId, sources) {
    const button = document.getElementById(buttonId);
    if (!button) return;

    let status = "idle";
    let openAfterLoad = false;

    button.addEventListener("click", event => {
      if (status === "loaded") return;

      // Le premier toucher lance le chargement, puis le clic est rejoué une
      // seule fois lorsque tous les scripts requis sont réellement prêts.
      event.preventDefault();
      event.stopImmediatePropagation();
      openAfterLoad = true;

      if (status === "loading") return;
      status = "loading";
      button.setAttribute("aria-busy", "true");

      loadInOrder(sources).then(() => {
        status = "loaded";
        button.removeAttribute("aria-busy");
        if (openAfterLoad) {
          openAfterLoad = false;
          button.click();
        }
      }).catch(error => {
        status = "idle";
        openAfterLoad = false;
        button.removeAttribute("aria-busy");
        button.setAttribute("data-module-load-error", "true");
        console.error("[SoninkeGPT] module secondaire indisponible :", error);
      });
    });
  }

  attachLazyFeature("academy-btn", [
    "academy-level-registry.js?v=20261222-level-registry-1",
    "academy.js?v=20261221-academy-runtime-3",
    "academy-practice.js?v=20261227-tap-answer-2"
  ]);

  attachLazyFeature("an-dutu-btn", [
    "an-dutu-media.js?v=20261221-an-dutu-media-2",
    "an-dutu-media-archive.js?v=20261221-an-dutu-archive-1",
    "an-dutu-backup-crypto.js?v=20261221-an-dutu-crypto-1",
    "an-dutu-review.js?v=20261221-an-dutu-review-1",
    "an-dutu.js?v=20261231-community-memory-1"
  ]);
})();
