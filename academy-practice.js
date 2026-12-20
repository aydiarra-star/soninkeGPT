/* SoninkeGPT — exercices pratiques du parcours débutant.
 * Les questions sont construites uniquement à partir des formes et traductions
 * déjà affichées depuis le corpus validé. Aucun exemple linguistique n'est généré.
 */
(function (root, factory) {
  const core = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = core;
  if (root) root.SoninkeAcademyPractice = core;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function normalize(value) {
    return String(value || "").normalize("NFC").trim()
      .toLocaleLowerCase("fr").replace(/\s+/g, " ");
  }

  function buildQuestions(items, limit = 10) {
    const source = Array.isArray(items) ? items : [];
    const seen = new Set();
    const eligible = [];
    for (const item of source) {
      const form = String(item && item.form || "").trim();
      const french = String(item && item.french || "").trim();
      const identity = normalize(form);
      if (!form || !french || seen.has(identity)) continue;
      seen.add(identity);
      eligible.push({ form, french });
      if (eligible.length >= Math.max(1, Number(limit) || 10)) break;
    }
    return eligible.flatMap(item => [
      { type: "to-french", prompt: item.form, expected: item.french, label: "Traduisez en français" },
      { type: "to-soninke", prompt: item.french, expected: item.form, label: "Retrouvez la forme soninkée" }
    ]);
  }

  function grade(answer, expected) {
    return Boolean(normalize(expected)) && normalize(answer) === normalize(expected);
  }

  return { normalize, buildQuestions, grade };
});

(function () {
  if (typeof document === "undefined") return;
  const core = globalThis.SoninkeAcademyPractice;
  if (!core) return;

  function element(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  }

  function extractCorpusItems(detail) {
    const heading = [...detail.querySelectorAll("h5")]
      .find(node => node.textContent.trim().startsWith("Formes du corpus associées"));
    const list = heading && heading.nextElementSibling;
    if (!list || list.tagName !== "UL") return [];
    return [...list.querySelectorAll(":scope > li")].map(row => {
      const form = row.querySelector("strong[lang='snk']");
      const translation = row.querySelector("span");
      return {
        form: form ? form.textContent.trim() : "",
        french: translation ? translation.textContent.replace(/^\s*[—–-]\s*/, "").trim() : ""
      };
    }).filter(item => item.form && item.french);
  }

  function mountPractice(detail) {
    if (!detail || detail.querySelector(".academy-practice")) return;
    const items = extractCorpusItems(detail);
    if (!items.length) return;
    const questions = core.buildQuestions(items, 10);
    if (!questions.length) return;

    const section = element("section", "academy-practice");
    section.setAttribute("aria-label", "Exercices pratiques de la leçon");
    section.append(element("h5", "", "Entraînement actif"));
    section.append(element("p", "setting-info",
      "Deux exercices par forme disponible : traduire vers le français, puis retrouver la forme soninkée. Les réponses sont comparées exactement aux entrées du corpus."));

    const start = element("button", "btn-secondary academy-practice-start", "Commencer les exercices");
    start.type = "button";
    section.append(start);
    const stage = element("div", "academy-practice-stage");
    stage.hidden = true;
    section.append(stage);
    detail.append(section);

    let index = 0;
    let correct = 0;
    let attempts = 0;
    let checked = false;

    function renderQuestion() {
      stage.replaceChildren();
      checked = false;
      if (index >= questions.length) {
        stage.append(element("p", "academy-practice-result",
          `Séance terminée : ${correct} bonne(s) réponse(s) sur ${attempts}. Vous pouvez recommencer pour consolider vos acquis.`));
        const restart = element("button", "btn-secondary", "Recommencer");
        restart.type = "button";
        restart.addEventListener("click", () => {
          index = 0; correct = 0; attempts = 0; renderQuestion();
        });
        stage.append(restart);
        return;
      }

      const question = questions[index];
      stage.append(element("p", "academy-practice-count", `Exercice ${index + 1} / ${questions.length}`));
      stage.append(element("p", "academy-practice-label", question.label));
      const prompt = element("p", "academy-practice-prompt", question.prompt);
      if (question.type === "to-soninke") prompt.lang = "fr";
      else prompt.lang = "snk";
      stage.append(prompt);

      const input = element("input", "academy-practice-input");
      input.type = "text";
      input.autocomplete = "off";
      input.spellcheck = false;
      input.setAttribute("aria-label", question.type === "to-french" ? "Votre traduction française" : "Votre réponse en soninké");
      input.lang = question.type === "to-soninke" ? "snk" : "fr";
      stage.append(input);

      const feedback = element("p", "academy-practice-feedback");
      feedback.setAttribute("aria-live", "polite");
      stage.append(feedback);

      const check = element("button", "btn-secondary", "Vérifier");
      check.type = "button";
      stage.append(check);
      const next = element("button", "btn-secondary", "Exercice suivant");
      next.type = "button";
      next.disabled = true;
      stage.append(next);

      function validate() {
        if (checked) return;
        checked = true;
        attempts += 1;
        const isCorrect = core.grade(input.value, question.expected);
        if (isCorrect) correct += 1;
        input.disabled = true;
        check.disabled = true;
        feedback.textContent = isCorrect
          ? "Bonne réponse."
          : `Réponse attendue : ${question.expected}`;
        next.disabled = false;
      }
      check.addEventListener("click", validate);
      input.addEventListener("keydown", event => {
        if (event.key === "Enter") validate();
      });
      next.addEventListener("click", () => { index += 1; renderQuestion(); });
      input.focus();
    }

    start.addEventListener("click", () => {
      start.hidden = true;
      stage.hidden = false;
      renderQuestion();
    });
  }

  function enhance() {
    mountPractice(document.querySelector(".academy-curriculum-detail"));
  }

  function observeLessons() {
    const host = document.querySelector("#academy-lessons");
    if (host && typeof MutationObserver === "function") {
      const observer = new MutationObserver(enhance);
      observer.observe(host, { childList: true, subtree: true });
    }
    enhance();
  }

  document.addEventListener("DOMContentLoaded", observeLessons, { once: true });
  document.addEventListener("click", event => {
    if (event.target.closest("[data-curriculum-lesson]")) {
      // L'écouteur de l'Académie met d'abord à jour le détail pendant la phase
      // de propagation sur #academy-lessons ; ce rappel intervient ensuite.
      enhance();
    }
  });
})();
