/* SoninkeGPT — Proverbes (taali) et devinettes (gunanŋe) sourcés.
 *
 * Le module ne contient AUCUN énoncé soninké en dur : les proverbes, devinettes
 * et gloses proviennent exclusivement de data/validation/proverbes-devinettes.json
 * (state.proverbs), avec leur attribution, leur statut des droits et leur statut
 * de validation propre. Les exercices de mémorisation ne manipulent que des mots
 * déjà présents dans l'énoncé source : aucune forme nouvelle n'est créée.
 */
(function (root, factory) {
  const core = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = core;
  if (root) root.SoninkeProverbsCore = core;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const STORAGE_KEY = "soninkegpt.proverbs.memory.v1";
  // Intervalles de révision (en jours) selon la boîte de mémorisation atteinte.
  const INTERVALS = [0, 1, 3, 7, 21, 45];

  function normalize(value) {
    return String(value || "").normalize("NFC").trim()
      .toLocaleLowerCase("fr").replace(/[’‘]/g, "'").replace(/\s+/g, " ");
  }

  // Découpage en mots de l'énoncé source, ponctuation de bord retirée mais
  // apostrophes internes conservées (d'i, an'xa, n'a…).
  function tokenize(statement) {
    return String(statement || "")
      .split(/\s+/)
      .map((raw) => raw.replace(/^[«»"“”.,!?;:()\[\]…]+|[«»"“”.,!?;:()\[\]…]+$/g, ""))
      .filter(Boolean);
  }

  function hashString(value) {
    let hash = 2166136261;
    const text = String(value || "");
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  // Mélange déterministe (seed = identifiant de l'énoncé) : le même énoncé
  // produit toujours le même ordre proposé, sans hasard non reproductible.
  function shuffleDeterministic(values, seed) {
    const list = values.slice();
    let state = hashString(seed) || 1;
    for (let i = list.length - 1; i > 0; i--) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const j = state % (i + 1);
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  // Exercice 1 : remettre les mots de l'énoncé attesté dans l'ordre de la source.
  function buildOrderExercise(item) {
    if (!item || !item.soninke) return null;
    const tokens = tokenize(item.soninke);
    if (tokens.length < 3) return null;
    let shuffled = shuffleDeterministic(tokens, item.id || item.soninke);
    // Éviter de proposer l'ordre déjà correct.
    if (shuffled.join(" ") === tokens.join(" ")) shuffled = shuffled.slice().reverse();
    return {
      type: "order",
      itemId: item.id || item.soninke,
      source: item.soninke,
      tokens: shuffled,
      expectedTokens: tokens
    };
  }

  function gradeOrder(sequence, expectedTokens) {
    const answer = (Array.isArray(sequence) ? sequence : tokenize(sequence)).map(normalize);
    const expected = (expectedTokens || []).map(normalize);
    return expected.length > 0 && answer.length === expected.length &&
      answer.every((token, index) => token === expected[index]);
  }

  // Exercice 2 : retrouver le mot manquant, choisi parmi les mots de l'énoncé.
  function buildClozeExercise(item, preferredForms = []) {
    if (!item || !item.soninke) return null;
    const tokens = tokenize(item.soninke);
    if (tokens.length < 2) return null;
    const preferred = new Set((preferredForms || []).map(normalize));
    let index = tokens.findIndex((token) => preferred.has(normalize(token)));
    if (index < 0) index = tokens.findIndex((token) => normalize(token).length >= 4);
    if (index < 0) index = Math.max(0, tokens.length - 1);
    const missing = tokens[index];
    const masked = tokens.map((token, position) => position === index ? "…" : token).join(" ");
    return {
      type: "cloze",
      itemId: item.id || item.soninke,
      source: item.soninke,
      masked,
      expected: missing,
      index
    };
  }

  function gradeCloze(answer, expected) {
    return Boolean(normalize(expected)) && normalize(answer) === normalize(expected);
  }

  // ── Mémoire espacée minimale (par énoncé), persistée sur l'appareil ──
  function readProgress(storage) {
    try {
      const target = storage || (typeof localStorage !== "undefined" ? localStorage : null);
      const parsed = JSON.parse(target?.getItem(STORAGE_KEY) || "{}");
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch { return {}; }
  }

  function saveProgress(progress, storage) {
    try {
      const target = storage || (typeof localStorage !== "undefined" ? localStorage : null);
      target?.setItem(STORAGE_KEY, JSON.stringify(progress || {}));
      return true;
    } catch { return false; }
  }

  function recordReview(progress, itemId, correct, now = Date.now()) {
    if (!itemId) return progress || {};
    const next = { ...(progress || {}) };
    const previous = next[itemId] || {};
    const box = correct ? Math.min(INTERVALS.length - 1, (Number(previous.box) || 0) + 1) : 0;
    const intervalDays = INTERVALS[box];
    next[itemId] = {
      box,
      reviews: (Number(previous.reviews) || 0) + 1,
      correct: (Number(previous.correct) || 0) + (correct ? 1 : 0),
      lastResult: correct ? "correct" : "incorrect",
      lastReviewedAt: new Date(now).toISOString(),
      dueAt: new Date(now + intervalDays * 86400000).toISOString()
    };
    return next;
  }

  function dueItems(items, progress, now = Date.now()) {
    const list = Array.isArray(items) ? items.filter((item) => item && item.id) : [];
    const records = progress || {};
    const stamp = (item) => {
      const record = records[item.id];
      if (!record) return 0; // jamais vu : prioritaire
      const due = Date.parse(record.dueAt || "");
      return Number.isFinite(due) ? due : 0;
    };
    return list.slice().sort((a, b) => {
      const dueA = stamp(a), dueB = stamp(b);
      const dueNowA = dueA <= now ? dueA : Number.MAX_SAFE_INTEGER;
      const dueNowB = dueB <= now ? dueB : Number.MAX_SAFE_INTEGER;
      if (dueNowA !== dueNowB) return dueNowA - dueNowB;
      return String(a.id).localeCompare(String(b.id));
    });
  }

  function summarize(item, progress) {
    const record = (progress || {})[item.id];
    if (!record) return "Notion à découvrir";
    const days = INTERVALS[Number(record.box) || 0];
    return `Boîte ${(Number(record.box) || 0) + 1}/${INTERVALS.length} · prochaine révision dans ${days} jour(s) · ${record.correct}/${record.reviews} réussites`;
  }

  return {
    STORAGE_KEY, INTERVALS, normalize, tokenize, shuffleDeterministic,
    buildOrderExercise, gradeOrder, buildClozeExercise, gradeCloze,
    readProgress, saveProgress, recordReview, dueItems, summarize
  };
});

/* UI : bouton déjà câblé dans app.js (openProverbsPanel → SoninkeProverbsUI.render). */
(function () {
  if (typeof document === "undefined") return;
  const core = globalThis.SoninkeProverbsCore;
  if (!core) return;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function proverbs() {
    // app.js déclare `const state` au niveau global du script classique :
    // la liaison est accessible par son nom, pas via globalThis.
    if (typeof state === "undefined" || !state) return [];
    return Array.isArray(state.proverbs) ? state.proverbs : [];
  }

  function renderList(container, onSelect) {
    const items = proverbs();
    if (!items.length) {
      container.replaceChildren(element("p", "setting-info",
        "Le référentiel de proverbes et de devinettes sourcés est en cours de chargement ou indisponible. Aucun énoncé n'est généré."));
      return;
    }
    const progress = core.readProgress();
    const ordered = core.dueItems(items, progress);
    const group = element("div", "proverbs-list");
    for (const item of ordered) {
      const card = element("article", "proverb-card");
      card.dataset.proverbId = item.id;
      const kind = item.kind === "devinette" ? "Devinette · gunanŋe" : "Proverbe · taali";
      card.append(element("span", "proverb-kind", kind));
      const snk = element("p", "proverb-snk", item.soninke);
      snk.lang = "snk";
      card.append(snk);
      card.append(element("p", "proverb-gloss", item.glose_fr + " — glose de la source, à vérifier"));
      if (item.reponse_snk) {
        card.append(element("p", "proverb-answer",
          `Réponse de la source : ${item.reponse_snk}${item.reponse_fr ? " (" + item.reponse_fr + ")" : ""} — à vérifier`));
      }
      const meta = element("p", "proverb-meta",
        `${item.attribution || "Attribution non renseignée"} · Droits : ${item.license_status} · Validation : énoncé cité, à valider par le référent`);
      card.append(meta);
      if (item.note) card.append(element("p", "proverb-note", item.note));
      const link = element("a", "proverb-source", "Voir la source");
      link.href = item.source_url || "#";
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      card.append(link);
      if (item.mots_cles && item.mots_cles.length) {
        const words = element("p", "proverb-words",
          "Mots du lexique validé présents dans l'énoncé : " +
          item.mots_cles.map((word) => `${word.mot_enonce} (${word.glos_lexicale})`).join(" · "));
        card.append(words);
      }
      card.append(element("p", "proverb-memory", core.summarize(item, progress)));
      const train = element("button", "btn-secondary btn-compact", "S'entraîner sur cet énoncé");
      train.type = "button";
      train.addEventListener("click", () => onSelect(item));
      card.append(train);
      group.append(card);
    }
    container.replaceChildren(group);
  }

  function renderTrainer(container, item) {
    const progress = core.readProgress();
    const preferred = (item.mots_cles || []).map((word) => word.mot_enonce || word.forme);
    let exercise = core.buildOrderExercise(item);
    if (!exercise) exercise = core.buildClozeExercise(item, preferred);
    if (!exercise) {
      container.replaceChildren(element("p", "setting-info",
        "Cet énoncé est trop court pour un exercice de remise en ordre."));
      return;
    }
    const section = element("section", "proverb-trainer");
    section.dataset.proverbId = item.id;
    section.append(element("h5", "", "Mémoriser l'énoncé et ses mots"));
    const quote = element("p", "proverb-snk", item.soninke);
    quote.lang = "snk";
    section.append(quote);
    section.append(element("p", "setting-info",
      "Exercice construit uniquement avec les mots de l'énoncé source : aucune forme n'est inventée."));
    const feedback = element("p", "proverb-feedback");
    feedback.setAttribute("aria-live", "polite");

    let isCorrect = false;
    let current = exercise;

    function finish() {
      const next = core.recordReview(progress, item.id, isCorrect);
      core.saveProgress(next);
      feedback.textContent = (isCorrect ? "Bonne réponse." : "Réponse à revoir.") +
        " " + core.summarize(item, next);
    }

    if (current.type === "order") {
      section.append(element("p", "proverb-label", "Remettez les mots dans l'ordre de l'énoncé attesté."));
      const answerArea = element("p", "proverb-answer-area", "Votre phrase…");
      const pool = element("div", "proverb-tokens");
      const expected = current.expectedTokens;
      // Chaque mot de la réserve est un bouton ; un clic le place dans la réponse.
      const placedTokens = () => [...answerArea.querySelectorAll(".proverb-token")].map((node) => node.dataset.token);
      const makeChip = (token) => {
        const chip = element("button", "proverb-token", token);
        chip.type = "button";
        chip.lang = "snk";
        chip.dataset.token = token;
        return chip;
      };
      for (const token of current.tokens) {
        const chip = makeChip(token);
        chip.addEventListener("click", () => {
          chip.remove();
          const placed = makeChip(token);
          // Retirer un mot déjà placé le renvoie dans la réserve.
          placed.addEventListener("click", () => {
            if (check.dataset.done === "1") return;
            placed.remove();
            pool.append(chip);
          });
          answerArea.append(placed);
        });
        pool.append(chip);
      }
      section.append(pool);
      section.append(answerArea);
      const check = element("button", "btn-secondary", "Vérifier");
      check.type = "button";
      check.disabled = true;
      // L'état « prêt à vérifier » est mis à jour à chaque sélection ou retrait.
      const refreshCheck = () => {
        if (check.dataset.done === "1") return;
        check.disabled = placedTokens().length !== expected.length;
      };
      answerArea.addEventListener("click", refreshCheck);
      pool.addEventListener("click", refreshCheck);
      check.addEventListener("click", () => {
        if (check.disabled || check.dataset.done === "1") return;
        isCorrect = core.gradeOrder(placedTokens(), expected);
        check.dataset.done = "1";
        finish();
        check.disabled = true;
      });
      section.append(check);
      section.append(feedback);
      const retry = element("button", "btn-secondary", "Recommencer");
      retry.type = "button";
      retry.addEventListener("click", () => renderTrainer(container, item));
      section.append(retry);
      container.replaceChildren(section);
      return;
    }

    // Exercice à trou : le mot manquant provient de l'énoncé source.
    section.append(element("p", "proverb-label", "Retrouvez le mot manquant de l'énoncé."));
    const masked = element("p", "proverb-masked", current.masked);
    section.append(masked);
    const input = element("input", "academy-practice-input");
    input.type = "text";
    input.lang = "snk";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.setAttribute("aria-label", "Mot manquant en soninké");
    section.append(input);
    const check = element("button", "btn-secondary", "Vérifier");
    check.type = "button";
    check.addEventListener("click", () => {
      if (check.disabled) return;
      isCorrect = core.gradeCloze(input.value, current.expected);
      if (!isCorrect) feedback.textContent = "Réponse attendue : " + current.expected + ". ";
      finish();
      check.disabled = true;
      input.disabled = true;
    });
    section.append(check);
    section.append(feedback);
    const retry = element("button", "btn-secondary", "Recommencer");
    retry.type = "button";
    retry.addEventListener("click", () => renderTrainer(container, item));
    section.append(retry);
    container.replaceChildren(section);
  }

  function render() {
    const host = document.querySelector("#proverbs-body");
    if (!host) return;
    const listHost = element("div", "proverbs-listing");
    const trainerHost = element("div", "proverbs-trainer-host");
    host.replaceChildren();
    renderList(listHost, (item) => renderTrainer(trainerHost, item));
    host.append(listHost, trainerHost);
  }

  globalThis.SoninkeProverbsUI = { render };
})();
