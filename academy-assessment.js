(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SoninkeAcademyAssessment = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const STORAGE_KEY = "soninkegpt.academy.level-assessments.v1";
  const UPPER_LEVELS = ["elementaire", "intermediaire", "avance", "maitrise"];
  const PASS_THRESHOLD = 80;
  const MIN_FORMS_TO_VALIDATE = 5;

  function normalize(value) {
    return String(value || "").normalize("NFC").trim().toLocaleLowerCase("fr").replace(/\s+/g, " ");
  }

  function buildQuestions(level, items, limit = 8, offset = 0) {
    if (!UPPER_LEVELS.includes(level)) return [];
    const unique = [];
    const seen = new Set();
    for (const item of Array.isArray(items) ? items : []) {
      const form = String(item && item.form || "").trim();
      const french = String(item && item.french || "").trim();
      const key = normalize(form);
      if (!key || !normalize(french) || seen.has(key)) continue;
      seen.add(key);
      unique.push({ form, french });
    }
    const count = Math.min(unique.length, Math.max(1, Number(limit) || 8));
    const start = unique.length ? ((Math.max(0, Number(offset) || 0) % unique.length)) : 0;
    const selected = Array.from({ length: count }, (_, index) => unique[(start + index) % unique.length]);
    const translations = [...new Set(unique.map(item => normalize(item.french)))];
    const questions = [];
    selected.forEach(item => {
      if (translations.length > 1) {
        const optionMap = new Map([[normalize(item.french), item.french]]);
        unique.forEach(candidate => {
          const key = normalize(candidate.french);
          if (key && !optionMap.has(key)) optionMap.set(key, candidate.french);
        });
        const choices = [...optionMap.values()].slice(0, 4);
        const offset = [...normalize(item.form)].reduce((sum, char) => sum + char.codePointAt(0), 0) % choices.length;
        const options = choices.slice(offset).concat(choices.slice(0, offset));
        if (options.length > 1) questions.push({ level, type: "recognize", form: item.form, expected: item.french, options });
      }
      questions.push({ level, type: "translate", form: item.form, expected: item.french });
      questions.push({ level, type: "write", form: item.form, expected: item.form, prompt: item.french });
    });
    return questions;
  }

  function grade(question, answer, core) {
    if (!question || !core || typeof core.gradeAnswer !== "function") return false;
    return core.gradeAnswer(answer, question.expected);
  }

  function summarize(correct, total, eligibleForms, threshold = PASS_THRESHOLD) {
    const safeTotal = Math.max(0, Number(total) || 0);
    const safeCorrect = Math.max(0, Math.min(safeTotal, Number(correct) || 0));
    const forms = Math.max(0, Number(eligibleForms) || 0);
    const percent = safeTotal ? Math.round(safeCorrect / safeTotal * 100) : 0;
    return {
      correct: safeCorrect,
      total: safeTotal,
      percent,
      eligibleForms: forms,
      canValidate: forms >= MIN_FORMS_TO_VALIDATE && safeTotal > 0 && percent >= threshold,
      minimumForms: MIN_FORMS_TO_VALIDATE,
      threshold
    };
  }

  function readProgress(storage) {
    try {
      const raw = storage && storage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch { return {}; }
  }

  function recordAttempt(progress, level, result, completedAt) {
    if (!UPPER_LEVELS.includes(level) || !result || !Number.isFinite(result.correct) ||
        !Number.isFinite(result.total) || result.total < 1) return progress || {};
    const previous = progress && progress[level] || {};
    const summary = summarize(result.correct, result.total, result.eligibleForms);
    return {
      ...(progress || {}),
      [level]: {
        attempts: (Number(previous.attempts) || 0) + 1,
        lastScore: summary.percent,
        bestScore: Math.max(Number(previous.bestScore) || 0, summary.percent),
        passed: Boolean(previous.passed || summary.canValidate),
        lastPassed: summary.canValidate,
        eligibleForms: summary.eligibleForms,
        lastCompletedAt: completedAt || new Date().toISOString()
      }
    };
  }

  function saveProgress(progress, storage) {
    try {
      if (!storage || typeof storage.setItem !== "function") return false;
      storage.setItem(STORAGE_KEY, JSON.stringify(progress || {}));
      return true;
    } catch { return false; }
  }

  function element(doc, tag, className, value) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  }

  function mount(container, level, items, core) {
    if (!container || !core || !UPPER_LEVELS.includes(level)) return false;
    const storage = (() => { try { return container.ownerDocument.defaultView.localStorage; } catch { return null; } })();
    let progress = readProgress(storage);
    const attemptOffset = (Number(progress[level] && progress[level].attempts) || 0) * 8;
    const questions = buildQuestions(level, items, 8, attemptOffset);
    const eligibleForms = new Set(questions.map(question => normalize(question.form))).size;
    container.replaceChildren();
    const doc = container.ownerDocument;
    const heading = element(doc, "h4", "", "Évaluation progressive du niveau");
    const intro = element(doc, "p", "setting-info",
      "Exercices générés uniquement à partir des formes et traductions validées disponibles dans ce niveau. Aucune phrase nouvelle n'est fabriquée.");
    const history = element(doc, "p", "academy-assessment-history", "");
    const stage = element(doc, "div", "academy-assessment-stage", "");
    const start = element(doc, "button", "btn-secondary academy-assessment-start", "Commencer l'évaluation");
    start.type = "button";
    container.append(heading, intro, history, start, stage);

    function updateHistory() {
      const previous = progress[level];
      if (!previous) {
        history.textContent = "Aucune évaluation enregistrée pour ce niveau.";
      } else {
        history.textContent = `Séances : ${previous.attempts} · dernier score : ${previous.lastScore}% · meilleur score : ${previous.bestScore}% · ${previous.passed ? "seuil de l'évaluation déjà atteint lors d'une séance précédente" : "seuil de validation non atteint"}.`;
      }
    }

    function finish(correct, total) {
      const summary = summarize(correct, total, eligibleForms);
      progress = recordAttempt(progress, level, {
        correct, total, eligibleForms
      });
      const saved = saveProgress(progress, storage);
      stage.replaceChildren();
      const result = element(doc, "p", "academy-assessment-result",
        `Résultat : ${summary.correct}/${summary.total} (${summary.percent}%). ${summary.canValidate
          ? "Seuil atteint : évaluation réussie pour cet échantillon."
          : eligibleForms < MIN_FORMS_TO_VALIDATE
            ? `Échantillon insuffisant : ${eligibleForms} forme(s) disponible(s), ${MIN_FORMS_TO_VALIDATE} nécessaires pour valider le niveau.`
            : `Seuil de validation : ${PASS_THRESHOLD}%.`}`);
      const note = element(doc, "p", "setting-info",
        "Cette évaluation mesure les tâches couvertes par le corpus disponible. Elle ne valide pas à elle seule la prononciation, la conversation libre ni toutes les compétences du niveau.");
      const storageNote = element(doc, "p", "setting-info", saved ? "Résultat enregistré sur cet appareil." : "Le stockage local est indisponible : le résultat ne sera pas conservé.");
      const restart = element(doc, "button", "btn-secondary", "Recommencer");
      restart.type = "button";
      restart.addEventListener("click", begin);
      stage.append(result, note, storageNote, restart);
      updateHistory();
    }

    function begin() {
      if (questions.length === 0) {
        stage.replaceChildren(element(doc, "p", "setting-info",
          "Évaluation indisponible : aucune paire forme-traduction validée n'est actuellement disponible pour ce niveau."));
        return;
      }
      start.hidden = true;
      let index = 0, correct = 0, answered = false;
      function show() {
        stage.replaceChildren();
        if (index >= questions.length) {
          finish(correct, questions.length);
          return;
        }
        const question = questions[index];
        stage.append(element(doc, "p", "academy-assessment-count", `Question ${index + 1}/${questions.length}`));
        const prompt = question.type === "recognize"
          ? `Que signifie « ${question.form} » ?`
          : question.type === "translate"
            ? `Traduisez en français : « ${question.form} »`
            : `Retrouvez la forme soninkée correspondant à : « ${question.prompt} »`;
        stage.append(element(doc, "p", "academy-assessment-question", prompt));
        const feedback = element(doc, "p", "academy-assessment-feedback", "");
        feedback.setAttribute("aria-live", "polite");
        const next = element(doc, "button", "btn-secondary", "Question suivante");
        next.type = "button";
        next.disabled = true;
        function submit(answer) {
          if (answered) return;
          answered = true;
          const ok = grade(question, answer, core);
          if (ok) correct += 1;
          feedback.textContent = ok ? "Bonne réponse." : `Réponse attendue dans le corpus : ${question.expected}`;
          stage.querySelectorAll("button, input").forEach(control => { control.disabled = true; });
          next.disabled = false;
        }
        if (question.type === "recognize") {
          question.options.forEach(option => {
            const button = element(doc, "button", "academy-assessment-option", option);
            button.type = "button";
            button.addEventListener("click", () => submit(option));
            stage.append(button);
          });
        } else {
          const input = element(doc, "input", "academy-assessment-input");
          input.type = "text";
          input.autocomplete = "off";
          input.setAttribute("aria-label", question.type === "write" ? "Réponse en soninké" : "Réponse en français");
          if (question.type === "write") input.setAttribute("lang", "snk");
          const check = element(doc, "button", "btn-secondary", "Vérifier");
          check.type = "button";
          check.addEventListener("click", () => submit(input.value));
          input.addEventListener("keydown", event => {
            if (event.key === "Enter") { event.preventDefault(); submit(input.value); }
          });
          stage.append(input, check);
          input.focus();
        }
        next.addEventListener("click", () => { index += 1; answered = false; show(); });
        stage.append(feedback, next);
      }
      show();
    }

    start.addEventListener("click", begin);
    updateHistory();
    if (eligibleForms < MIN_FORMS_TO_VALIDATE) {
      const availability = element(doc, "p", "setting-info",
        `Le niveau contient actuellement ${eligibleForms} forme(s) évaluables. L'entraînement reste possible, mais la validation officielle du niveau attend au moins ${MIN_FORMS_TO_VALIDATE} formes distinctes.`);
      container.append(availability);
    }
    return true;
  }

  return {
    STORAGE_KEY, UPPER_LEVELS, PASS_THRESHOLD, MIN_FORMS_TO_VALIDATE,
    normalize, buildQuestions, grade, summarize, readProgress,
    recordAttempt, saveProgress, mount
  };
});
