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

  // Questions numériques construites exclusivement à partir des entrées structurées de l'Académie.
  // Seule la première forme de référence est évaluée : variantes et formes à confirmer restent hors notation.
  function buildNumberQuestions(numbers, limit = 20) {
    const source = Array.isArray(numbers) ? numbers : [];
    const seen = new Set();
    const eligible = [];
    for (const item of source) {
      const value = String(item && item.value || "").trim();
      const french = String(item && item.french || "").trim();
      const forms = Array.isArray(item && item.forms) ? item.forms : [];
      const form = String(forms[0] || "").trim();
      const status = normalize(item && item.status);
      if (!value || !french || !form || status.includes("confirmer") ||
          status.includes("exclu") || seen.has(value)) continue;
      seen.add(value);
      eligible.push({ value, french, form });
      if (eligible.length >= Math.max(1, Number(limit) || 20)) break;
    }
    return eligible.flatMap(item => [
      { type: "digit-to-soninke", prompt: item.value, expected: item.form, form: item.form, french: item.french, value: item.value, label: "Écrivez le nombre en soninké" },
      { type: "french-to-soninke", prompt: item.french, expected: item.form, form: item.form, french: item.french, label: "Retrouvez la forme soninkée" }
    ]);
  }

  function buildNumberReviewQuestions(mistakes) {
    const source = Array.isArray(mistakes) ? mistakes : [];
    const seen = new Set();
    const eligible = [];
    for (const item of source) {
      const value = String(item && item.value || "").trim();
      const form = String(item && item.form || "").trim();
      const french = String(item && item.french || "").trim();
      const identity = value + "\\u0000" + normalize(form);
      if (!value || value === "0" || !form || !french || seen.has(identity)) continue;
      seen.add(identity);
      eligible.push({ value, form, french });
    }
    return eligible.flatMap(item => [
      { type: "digit-to-soninke", prompt: item.value, expected: item.form, form: item.form, french: item.french, value: item.value, label: "Révision : écrivez le nombre en soninké" },
      { type: "french-to-soninke", prompt: item.french, expected: item.form, form: item.form, french: item.french, value: item.value, label: "Révision : retrouvez la forme soninkée" }
    ]);
  }

  function grade(answer, expected) {
    return Boolean(normalize(expected)) && normalize(answer) === normalize(expected);
  }

  const STORAGE_KEY = "soninkegpt.academy.practice.v1";

  function readProgress(storage) {
    try {
      const raw = (storage || (typeof localStorage !== "undefined" ? localStorage : null))
        ?.getItem(STORAGE_KEY);
      const parsed = JSON.parse(raw || "{}");
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch { return {}; }
  }

  function recordAssessment(progress, lessonId, result) {
    if (!lessonId || !result || !Number.isFinite(result.correct) ||
        !Number.isFinite(result.total) || result.total < 1) return progress || {};
    const next = { ...(progress || {}) };
    const previous = next[lessonId] || {};
    const score = Math.max(0, Math.min(100, Math.round(result.correct / result.total * 100)));
    const mistakes = Array.isArray(result.mistakes) ? result.mistakes
      .filter(item => item && item.form && item.french)
      .map(item => ({ form: String(item.form), french: String(item.french) })) : [];
    next[lessonId] = {
      attempts: (Number(previous.attempts) || 0) + 1,
      lastScore: score,
      bestScore: Math.max(Number(previous.bestScore) || 0, score),
      lastCompletedAt: result.completedAt || new Date().toISOString(),
      mistakes
    };
    return next;
  }

  function saveProgress(progress, storage) {
    try {
      const target = storage || (typeof localStorage !== "undefined" ? localStorage : null);
      target?.setItem(STORAGE_KEY, JSON.stringify(progress || {}));
      return true;
    } catch { return false; }
  }

  function summarizeCurriculumProgress(lessons, progress, threshold = 80) {
    const eligible = (Array.isArray(lessons) ? lessons : [])
      .filter(lesson => lesson && lesson.id && Number(lesson.availableForms) > 0);
    const records = progress && typeof progress === "object" ? progress : {};
    const assessed = eligible.filter(lesson => Number(records[lesson.id]?.attempts) > 0);
    const mastered = eligible.filter(lesson =>
      Number(records[lesson.id]?.bestScore) >= threshold);
    return {
      eligible: eligible.length,
      assessed: assessed.length,
      mastered: mastered.length,
      threshold,
      percent: eligible.length ? Math.round(mastered.length / eligible.length * 100) : 0
    };
  }

  return { normalize, buildQuestions, buildNumberQuestions, buildNumberReviewQuestions, grade, readProgress, recordAssessment, saveProgress, summarizeCurriculumProgress, STORAGE_KEY };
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
    const lessonArticle = detail.querySelector("[data-academy-curriculum-id]") || detail.closest("[data-academy-curriculum-id]");
    const lessonId = lessonArticle && lessonArticle.dataset.academyCurriculumId;
    if (!lessonId) return;
    const questions = core.buildQuestions(items, 10);
    if (!questions.length) return;

    const section = element("section", "academy-practice");
    section.setAttribute("aria-label", "Exercices pratiques de la leçon");
    section.append(element("h5", "", "Entraînement actif"));
    section.append(element("p", "setting-info",
      "Deux exercices par forme disponible : traduire vers le français, puis retrouver la forme soninkée. Les réponses sont comparées exactement aux entrées du corpus."));
    const previous = core.readProgress()[lessonId];
    const history = element("p", "academy-practice-history", previous
      ? `Votre progression : ${previous.attempts} séance(s) · dernier résultat ${previous.lastScore}% · meilleur résultat ${previous.bestScore}%.`
      : "Aucune évaluation enregistrée pour cette leçon. Votre progression sera conservée sur cet appareil.");
    section.append(history);

    const start = element("button", "btn-secondary academy-practice-start", "Commencer les exercices");
    start.type = "button";
    section.append(start);
    const stage = element("div", "academy-practice-stage");
    stage.hidden = true;
    section.append(stage);
    detail.append(section);

    let sessionQuestions = questions;
    let index = 0;
    let correct = 0;
    let attempts = 0;
    let checked = false;
    let mistakes = [];

    function renderQuestion() {
      stage.replaceChildren();
      checked = false;
      if (index >= sessionQuestions.length) {
        const saved = core.recordAssessment(core.readProgress(), lessonId, {
          correct, total: attempts, mistakes
        });
        const persisted = core.saveProgress(saved);
        renderCurriculumOverview();
        const percent = attempts ? Math.round(correct / attempts * 100) : 0;
        history.textContent = `Votre progression : ${saved[lessonId].attempts} séance(s) · dernier résultat ${percent}% · meilleur résultat ${saved[lessonId].bestScore}%.`;
        stage.append(element("p", "academy-practice-result",
          `Séance terminée : ${correct} bonne(s) réponse(s) sur ${attempts} (${percent}%). ${persisted ? "Résultat enregistré sur cet appareil." : "Enregistrement indisponible sur cet appareil."}`));
        if (mistakes.length) {
          const review = element("button", "btn-secondary", "Réviser mes erreurs");
          review.type = "button";
          review.addEventListener("click", () => {
            sessionQuestions = core.buildQuestions(mistakes, 10);
            index = 0; correct = 0; attempts = 0; mistakes = [];
            renderQuestion();
          });
          stage.append(review);
        }
        const restart = element("button", "btn-secondary", "Recommencer la leçon");
        restart.type = "button";
        restart.addEventListener("click", () => {
          sessionQuestions = questions;
          index = 0; correct = 0; attempts = 0; mistakes = []; renderQuestion();
        });
        stage.append(restart);
        return;
      }

      const question = sessionQuestions[index];
      stage.append(element("p", "academy-practice-count", `Exercice ${index + 1} / ${sessionQuestions.length}`));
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
        else mistakes.push({ form: question.type === "to-french" ? question.prompt : question.expected,
          french: question.type === "to-french" ? question.expected : question.prompt });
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

  function renderCurriculumOverview() {
    const curriculum = document.querySelector(".academy-curriculum");
    if (!curriculum) return;
    let panel = curriculum.querySelector(".academy-curriculum-progress");
    if (!panel) {
      panel = element("section", "academy-curriculum-progress");
      panel.setAttribute("aria-live", "polite");
      const heading = curriculum.querySelector("#academy-curriculum-title");
      if (heading) heading.insertAdjacentElement("afterend", panel);
      else curriculum.prepend(panel);
    }
    const lessons = [...curriculum.querySelectorAll("[data-curriculum-lesson]")].map(button => ({
      id: button.dataset.curriculumLesson,
      availableForms: Number(button.dataset.curriculumForms) || 0
    }));
    const summary = core.summarizeCurriculumProgress(lessons, core.readProgress());
    panel.replaceChildren();
    panel.append(element("strong", "", "Votre progression"));
    panel.append(element("p", "", summary.eligible
      ? `${summary.mastered} leçon(s) maîtrisée(s) sur ${summary.eligible} avec du contenu disponible · ${summary.assessed} déjà évaluée(s).`
      : "Les évaluations apparaîtront lorsque des formes validées seront disponibles."));
    const track = element("div", "academy-curriculum-progress-track");
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-label", "Leçons maîtrisées du parcours débutant");
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", "100");
    track.setAttribute("aria-valuenow", String(summary.percent));
    const fill = element("span", "academy-curriculum-progress-fill");
    fill.style.width = `${summary.percent}%`;
    track.append(fill);
    panel.append(track);
    panel.append(element("small", "", `Une leçon est comptée comme maîtrisée à partir de ${summary.threshold}% au meilleur résultat. Les leçons sans contenu disponible ne sont pas comptées.`));
  }

  function mountNumberPractice() {
    const detail = [...document.querySelectorAll("details.academy-lesson")]
      .find(node => normalize(node.querySelector("summary")?.textContent).includes("compter et comprendre les nombres"));
    if (!detail || detail.querySelector(".academy-number-practice")) return;
    const rows = [...detail.querySelectorAll("table tbody tr")].map(row => {
      const cells = row.querySelectorAll("th, td");
      return {
        value: cells[0]?.textContent.trim() || "",
        forms: (cells[1]?.textContent || "").split("/").map(value => value.trim()).filter(Boolean),
        french: cells[3]?.textContent.trim() || "",
        status: cells[4]?.textContent.trim() || ""
      };
    }).filter(item => item.value && item.forms.length && item.french);
    const questions = core.buildNumberQuestions(rows, 20);
    if (!questions.length) return;

    const section = element("section", "academy-practice academy-number-practice");
    section.setAttribute("aria-label", "Exercices pratiques de numération");
    section.append(element("h5", "", "Atelier de numération"));
    section.append(element("p", "setting-info",
      "Associez les chiffres et les traductions aux formes principales documentées. Les variantes sont visibles dans la fiche, mais ne sont pas notées comme interchangeables. Le zéro reste exclu tant qu'il n'est pas confirmé."));
    const previous = core.readProgress().numbers;
    const history = element("p", "academy-practice-history", previous
      ? `Votre progression : ${previous.attempts} séance(s) · dernier résultat ${previous.lastScore}% · meilleur résultat ${previous.bestScore}%.`
      : "Aucune évaluation enregistrée pour la numération.");
    section.append(history);
    const start = element("button", "btn-secondary academy-practice-start", "Commencer la numération");
    start.type = "button";
    section.append(start);
    const stage = element("div", "academy-practice-stage");
    stage.hidden = true;
    section.append(stage);
    detail.append(section);

    let sessionQuestions = questions.slice();
    let index = 0, correct = 0, attempts = 0, checked = false, mistakes = [];
    function render() {
      stage.replaceChildren();
      checked = false;
      if (index >= sessionQuestions.length) {
        const saved = core.recordAssessment(core.readProgress(), "numbers", { correct, total: attempts, mistakes });
        const persisted = core.saveProgress(saved);
        renderCurriculumOverview();
        const percent = attempts ? Math.round(correct / attempts * 100) : 0;
        history.textContent = `Votre progression : ${saved.numbers.attempts} séance(s) · dernier résultat ${percent}% · meilleur résultat ${saved.numbers.bestScore}%.`;
        stage.append(element("p", "academy-practice-result",
          `Séance terminée : ${correct} bonne(s) réponse(s) sur ${attempts} (${percent}%). ${persisted ? "Résultat enregistré sur cet appareil." : "Enregistrement indisponible sur cet appareil."}`));
        if (mistakes.length) {
          const review = element("button", "btn-secondary", "Réviser mes erreurs");
          review.type = "button";
          review.addEventListener("click", () => { sessionQuestions = core.buildNumberReviewQuestions(mistakes); index = 0; correct = 0; attempts = 0; mistakes = []; render(); });
          stage.append(review);
        }
        const restart = element("button", "btn-secondary", "Recommencer");
        restart.type = "button";
        restart.addEventListener("click", () => { sessionQuestions = questions.slice(); index = 0; correct = 0; attempts = 0; mistakes = []; render(); });
        stage.append(restart);
        return;
      }
      const question = sessionQuestions[index];
      stage.append(element("p", "academy-practice-count", `Exercice ${index + 1} / ${questions.length}`));
      stage.append(element("p", "academy-practice-label", question.label));
      const prompt = element("p", "academy-practice-prompt", question.prompt);
      prompt.lang = question.type === "french-to-soninke" ? "fr" : "und";
      stage.append(prompt);
      const input = element("input", "academy-practice-input");
      input.type = "text"; input.autocomplete = "off"; input.spellcheck = false;
      input.lang = "snk"; input.setAttribute("aria-label", "Votre réponse en soninké");
      stage.append(input);
      const feedback = element("p", "academy-practice-feedback");
      feedback.setAttribute("aria-live", "polite");
      stage.append(feedback);
      const check = element("button", "btn-secondary", "Vérifier");
      check.type = "button"; stage.append(check);
      const next = element("button", "btn-secondary", "Exercice suivant");
      next.type = "button"; next.disabled = true; stage.append(next);
      function validate() {
        if (checked) return;
        checked = true; attempts += 1;
        const isCorrect = core.grade(input.value, question.expected);
        if (isCorrect) correct += 1;
        else mistakes.push({ form: question.form, french: question.french, value: question.value });
        input.disabled = true; check.disabled = true;
        feedback.textContent = isCorrect ? "Bonne réponse." : `Réponse attendue : ${question.expected}`;
        next.disabled = false;
      }
      check.addEventListener("click", validate);
      input.addEventListener("keydown", event => { if (event.key === "Enter") validate(); });
      next.addEventListener("click", () => { index += 1; render(); });
      input.focus();
    }
    start.addEventListener("click", () => { start.hidden = true; stage.hidden = false; render(); });
  }

  function enhance() {
    renderCurriculumOverview();
    mountNumberPractice();
    mountPractice(document.querySelector(".academy-curriculum-detail"));
  }

  function observeLessons() {
    const host = document.querySelector("#academy-lessons");
    if (host && typeof MutationObserver === "function") {
      const observer = new MutationObserver(records => {
        // Ignore mutations made by our own progress panel. Observing the panel
        // while replacing its children caused an endless observer -> enhance()
        // -> replaceChildren() cycle that froze the main thread on startup.
        const hasExternalMutation = records.some(record => {
          const target = record.target;
          const element = target && target.nodeType === 1
            ? target
            : target && target.parentElement;
          return !element?.closest(".academy-curriculum-progress");
        });
        if (hasExternalMutation) enhance();
      });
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
