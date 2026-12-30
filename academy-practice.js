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
    const uniqueForms = [];
    for (const item of source) {
      const form = String(item && item.form || "").trim();
      const french = String(item && item.french || "").trim();
      const identity = normalize(form);
      if (!form || !french || seen.has(identity)) continue;
      seen.add(identity);
      uniqueForms.push({ form, french });
    }
    // Une traduction française partagée par plusieurs formes ne permet pas
    // de corriger sûrement l'exercice français → soninké : on exclut toutes
    // les formes concernées, sans choisir arbitrairement une réponse.
    const glossCounts = new Map();
    uniqueForms.forEach(item => {
      const gloss = normalize(item.french);
      glossCounts.set(gloss, (glossCounts.get(gloss) || 0) + 1);
    });
    const eligible = uniqueForms
      .filter(item => glossCounts.get(normalize(item.french)) === 1)
      .slice(0, Math.max(1, Number(limit) || 10));
    return eligible.flatMap(item => [
      { type: "to-french", prompt: item.form, expected: item.french, label: "Traduisez en français" },
      { type: "to-soninke", prompt: item.french, expected: item.form, label: "Retrouvez la forme soninkée" }
    ]);
  }

  function grade(answer, expected) {
    return Boolean(normalize(expected)) && normalize(answer) === normalize(expected);
  }

  function spreadSample(items, limit) {
    const source = Array.isArray(items) ? items : [];
    if (source.length <= limit) return source.slice();
    if (limit <= 1) return [source[0]];
    const selected = [];
    for (let index = 0; index < limit; index += 1) {
      const position = Math.round(index * (source.length - 1) / (limit - 1));
      if (!selected.includes(source[position])) selected.push(source[position]);
    }
    return selected;
  }

  function choiceSet(values, expected, index = 0, size = 4) {
    const unique = [...new Set((values || []).map(value => String(value || "").trim()).filter(Boolean))];
    const answer = String(expected || "").trim();
    const pool = unique.filter(value => normalize(value) !== normalize(answer));
    const offset = pool.length ? index % pool.length : 0;
    const distractors = pool.slice(offset).concat(pool.slice(0, offset)).slice(0, Math.max(0, size - 1));
    // Ne pas placer systématiquement la bonne réponse en première position :
    // l'ordre est déterministe pour garder les tests reproductibles.
    const answerPosition = distractors.length ? index % (distractors.length + 1) : 0;
    distractors.splice(answerPosition, 0, answer);
    return distractors;
  }

  function buildProgressiveAssessments(foundations, options = {}) {
    const modules = Array.isArray(foundations) ? foundations : [];
    const alphabet = modules.find(module => module && module.id === "alphabet");
    const numberModule = modules.find(module => module && module.id === "numbers");
    const alphabetRows = (alphabet && Array.isArray(alphabet.sounds) ? alphabet.sounds : [])
      .filter(row => Array.isArray(row) && row.length >= 4 && row[0] && row[2]
        && String(row[2]).normalize("NFC").includes(String(row[0]).normalize("NFC")));
    const graphemes = alphabetRows.map(row => String(row[0]));
    const alphabetQuestions = alphabetRows.map((row, index) => ({
      id: "graphème:" + normalize(row[0]),
      type: "choice",
      label: "Reconnaissance de l’alphabet",
      prompt: "Dans la fiche de l’alphabet, quel graphème est illustré par « " + row[2] + " » ?",
      expected: String(row[0]),
      options: choiceSet(graphemes, row[0], index),
      source: "alphabet"
    })).filter(question => question.options.length >= 2);

    const numberRows = (numberModule && Array.isArray(numberModule.numbers) ? numberModule.numbers : [])
      .filter(item => item && item.value && item.french && Array.isArray(item.forms)
        && item.forms[0] && !/confirmer|exclu/i.test(String(item.status || "")))
      .filter((item, index, list) => list.findIndex(candidate => String(candidate.value) === String(item.value)) === index);
    const primaryForms = numberRows.map(item => String(item.forms[0]));
    const numericValues = numberRows.map(item => String(item.value));
    const numberQuestions = spreadSample(numberRows, Number(options.numberSampleSize) || 10)
      .flatMap((item, index) => {
        const form = String(item.forms[0]);
        return [
          {
            id: "nombre-forme:" + item.value,
            type: "choice",
            label: "Associer un nombre à sa forme",
            prompt: "Quelle forme principale correspond à " + item.value + " (" + item.french + ") ?",
            expected: form,
            options: choiceSet(primaryForms, form, index),
            source: "numbers"
          },
          {
            id: "forme-nombre:" + item.value,
            type: "choice",
            label: "Reconnaître une forme numérique",
            prompt: "À quelle valeur correspond la forme « " + form + " » ?",
            expected: String(item.value),
            options: choiceSet(numericValues, item.value, index + 1),
            source: "numbers"
          }
        ];
      }).filter(question => question.options.length >= 2);

    const finalAlphabet = spreadSample(alphabetQuestions, Number(options.finalAlphabetSize) || 8);
    const finalNumbers = spreadSample(numberQuestions, Number(options.finalNumberSize) || 12);
    // Le parcours débutant est séquentiel : ne pas proposer la numération
    // sans l'étape alphabet, ni le bilan sans les deux domaines évaluables.
    const stages = [];
    let beginnerProgressionBlocked = false;
    if (alphabetQuestions.length) {
      stages.push({ id: "alphabet", title: "Étape 1 — Alphabet et graphèmes", threshold: 80, questions: alphabetQuestions });
    } else {
      beginnerProgressionBlocked = true;
    }
    if (!beginnerProgressionBlocked && numberQuestions.length) {
      stages.push({ id: "numbers", title: "Étape 2 — Numération", threshold: 80, questions: numberQuestions });
    } else {
      beginnerProgressionBlocked = true;
    }
    if (!beginnerProgressionBlocked && finalAlphabet.length && finalNumbers.length) {
      stages.push({ id: "final", title: "Étape 3 — Bilan du niveau Débutant", threshold: 80, questions: finalAlphabet.concat(finalNumbers) });
    } else {
      beginnerProgressionBlocked = true;
    }

    // Les niveaux suivants sont évalués uniquement après le bilan débutant,
    // sur les entrées déjà filtrées et attestées par buildLessons().
    // Les traductions ambiguës sont écartées et aucun niveau n'est sauté.
    const levelLabels = { elementaire: "Élémentaire", intermediaire: "Intermédiaire", avance: "Avancé", maitrise: "Maîtrise" };
    let progressionBlocked = beginnerProgressionBlocked;
    for (const level of ["elementaire", "intermediaire", "avance", "maitrise"]) {
      if (progressionBlocked) continue;
      const levelData = (Array.isArray(options.levelLessons) ? options.levelLessons : [])
        .find(item => item && item.id === level);
      const source = Array.isArray(levelData && levelData.items) ? levelData.items : [];
      const uniqueForms = new Map();
      for (const item of source) {
        const form = String(item && item.form || "").trim();
        const french = String(item && item.french || "").trim();
        const formKey = normalize(form);
        if (!form || !french || !formKey || uniqueForms.has(formKey)) continue;
        uniqueForms.set(formKey, { form, french });
      }
      const rows = [...uniqueForms.values()];
      const glossCounts = new Map();
      rows.forEach(item => glossCounts.set(normalize(item.french),
        (glossCounts.get(normalize(item.french)) || 0) + 1));
      const eligibleRows = rows.filter(item => glossCounts.get(normalize(item.french)) === 1);
      const forms = eligibleRows.map(item => item.form);
      const glosses = eligibleRows.map(item => item.french);
      const questions = spreadSample(eligibleRows, Number(options.levelSampleSize) || 8)
        .flatMap((item, index) => [
          {
            id: level + ":form:" + normalize(item.form),
            type: "choice",
            label: "Compréhension du vocabulaire — " + (levelLabels[level]),
            prompt: "Que signifie la forme « " + item.form + " » ?",
            expected: item.french,
            options: choiceSet(glosses, item.french, index),
            form: item.form,
            french: item.french,
            source: level
          },
          {
            id: level + ":gloss:" + normalize(item.form),
            type: "choice",
            label: "Reconnaissance du vocabulaire — " + (levelLabels[level]),
            prompt: "Quelle forme correspond à « " + item.french + " » ?",
            expected: item.form,
            options: choiceSet(forms, item.form, index + 1),
            form: item.form,
            french: item.french,
            source: level
          }
        ]).filter(question => question.options.length >= 2);
      if (questions.length) {
        stages.push({
          id: level + "-lexique",
          title: "Évaluation lexicale — " + levelLabels[level],
          threshold: 80,
          questions
        });
      } else {
        // Pas de saut de niveau : une étape supérieure reste masquée tant que
        // le niveau précédent ne dispose pas d'assez de données non ambiguës.
        progressionBlocked = true;
      }
    }
    return stages;
  }

  function assessmentProgressKey(stage) {
    if (!stage || !stage.id || !Array.isArray(stage.questions)) return "";
    const snapshot = JSON.stringify({
      threshold: Number(stage.threshold) || 0,
      questions: stage.questions.map(question => ({
      id: question.id || "",
      prompt: question.prompt || "",
      expected: question.expected || "",
      options: Array.isArray(question.options) ? question.options : []
      }))
    });
    // Empreinte déterministe : une modification du questionnaire invalide
    // uniquement la note de cette version, sans effacer les autres étapes.
    let hash = 2166136261;
    for (let index = 0; index < snapshot.length; index += 1) {
      hash ^= snapshot.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return "beginner-stage:" + stage.id + ":" + (hash >>> 0).toString(16);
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

  function buildChoiceOptions(questions, question, index = 0, size = 4) {
    const source = Array.isArray(questions) ? questions : [];
    if (!question || !question.type) return [];
    const candidates = source
      .filter(item => item && item.type === question.type)
      .map(item => item.expected);
    const unique = [...new Set(candidates.map(value => String(value || "").trim()).filter(Boolean))];
    if (unique.length < 2) return [];
    return choiceSet(unique, question.expected, index, size);
  }

  return { normalize, buildQuestions, buildChoiceOptions, grade, readProgress, recordAssessment, saveProgress, summarizeCurriculumProgress, buildProgressiveAssessments, assessmentProgressKey, STORAGE_KEY };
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
    // Sélection par attribut (stable quelle que soit la langue de l'interface),
    // avec repli sur le libellé français historique.
    const heading = detail.querySelector("h5[data-academy-corpus-list]")
      || [...detail.querySelectorAll("h5")]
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
      "Répondez en touchant une proposition lorsque les choix sont fiables. Lorsqu’une production écrite est nécessaire, vous pouvez saisir votre réponse et la valider. Chaque forme non ambiguë retenue pour cette leçon donne lieu à deux exercices."));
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

      const feedback = element("p", "academy-practice-feedback");
      feedback.setAttribute("aria-live", "polite");
      stage.append(feedback);

      const next = element("button", "btn-secondary", "Exercice suivant");
      next.type = "button";
      next.disabled = true;

      function validate(value) {
        if (checked) return;
        checked = true;
        attempts += 1;
        const isCorrect = core.grade(value, question.expected);
        if (isCorrect) correct += 1;
        else mistakes.push({ form: question.type === "to-french" ? question.prompt : question.expected,
          french: question.type === "to-french" ? question.expected : question.prompt });
        feedback.textContent = isCorrect
          ? "Bonne réponse."
          : `Réponse attendue : ${question.expected}`;
        stage.querySelectorAll(".academy-practice-choices button, .academy-practice-input, .academy-practice-check, .academy-practice-write").forEach(control => {
          control.disabled = true;
        });
        next.disabled = false;
      }

      const options = core.buildChoiceOptions(sessionQuestions, question, index, 4);
      if (options.length >= 2) {
        const choices = element("div", "academy-practice-choices");
        choices.setAttribute("role", "group");
        choices.setAttribute("aria-label", "Choisissez votre réponse");
        options.forEach(option => {
          const choice = element("button", "btn-secondary", option);
          choice.type = "button";
          choice.addEventListener("click", () => validate(option));
          choices.append(choice);
        });
        stage.append(choices);
      }

      const write = element("button", "btn-secondary academy-practice-write",
        options.length >= 2 ? "Écrire ma réponse" : "Saisir ma réponse");
      write.type = "button";
      stage.append(write);
      const writing = element("div", "academy-practice-writing");
      writing.hidden = options.length >= 2;
      const input = element("input", "academy-practice-input");
      input.type = "text";
      input.autocomplete = "off";
      input.spellcheck = false;
      input.setAttribute("aria-label", question.type === "to-french" ? "Votre traduction française" : "Votre réponse en soninké");
      input.lang = question.type === "to-soninke" ? "snk" : "fr";
      const check = element("button", "btn-secondary academy-practice-check", "Valider ma réponse");
      check.type = "button";
      writing.append(input, check);
      stage.append(writing);
      write.hidden = options.length < 2;
      write.addEventListener("click", () => {
        writing.hidden = false;
        write.hidden = true;
        input.focus();
      });
      check.addEventListener("click", () => validate(input.value));
      input.addEventListener("keydown", event => {
        if (event.key === "Enter") validate(input.value);
      });
      stage.append(next);
      next.addEventListener("click", () => { index += 1; renderQuestion(); });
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

  function mountProgressiveAssessment() {
    const curriculum = document.querySelector(".academy-curriculum");
    const academy = globalThis.SoninkeAcademyCore;
    if (!curriculum || !academy || !Array.isArray(academy.FOUNDATION_MODULES)) return;
    let panel = curriculum.querySelector(".academy-progressive-assessment");
    const stages = core.buildProgressiveAssessments(academy.FOUNDATION_MODULES, {
      levelLessons: globalThis.SoninkeAcademyLessons || []
    });
    const signature = stages.map(stage => stage.id + ":" + stage.questions.map(question => question.id + "=" + question.expected).join(",")).join("|");
    if (panel?.dataset.mounted === "true" && panel.dataset.signature === signature) return;
    if (!panel) {
      panel = element("section", "academy-progressive-assessment");
      panel.setAttribute("aria-label", "Évaluations progressives de l’Académie Soninké");
      curriculum.append(panel);
    }
    panel.dataset.mounted = "true";
    panel.dataset.signature = signature;
    const progress = core.readProgress();
    const records = stages.map(stage => ({
      stage,
      record: progress[core.assessmentProgressKey(stage)] || {}
    }));
    const firstUnmastered = records.findIndex(({ stage, record }) =>
      !(Number(record.bestScore) >= stage.threshold));
    const unlockedIndex = firstUnmastered < 0 ? stages.length : firstUnmastered;
    panel.replaceChildren();
    panel.append(element("h4", "", "Évaluations progressives"));
    panel.append(element("p", "setting-info",
      "Les exercices s’appuient sur les fiches de référence et les formes confirmées disponibles à chaque niveau. Les contenus absents ou ambigus sont écartés. Seuil de réussite : 80 %."));
    const overview = element("ol", "academy-assessment-stages");
    records.forEach(({ stage, record }, index) => {
      const item = element("li", "", stage.title + " — " +
        (Number(record.attempts) > 0
          ? "meilleur résultat " + Number(record.bestScore) + " %"
          : "pas encore évaluée") +
        (index > unlockedIndex ? " · étape verrouillée" : ""));
      overview.append(item);
    });
    panel.append(overview);
    if (!stages.length) {
      panel.append(element("p", "setting-info", "Aucune question ne peut être construite à partir des données actuellement disponibles."));
      return;
    }
    if (unlockedIndex === stages.length) {
      panel.append(element("p", "academy-assessment-success",
        "Toutes les étapes disponibles sont réussies. Les compétences validées sont celles effectivement couvertes par les évaluations."));
      return;
    }
    const stage = stages[unlockedIndex];
    const start = element("button", "btn-secondary", "Commencer : " + stage.title);
    start.type = "button";
    panel.append(start);
    const stageHost = element("div", "academy-assessment-stage");
    stageHost.hidden = true;
    panel.append(stageHost);
    start.addEventListener("click", () => {
      start.hidden = true;
      stageHost.hidden = false;
      let index = 0;
      let correct = 0;
      const mistakes = [];
      function render() {
        stageHost.replaceChildren();
        if (index >= stage.questions.length) {
          const score = Math.round(correct / stage.questions.length * 100);
          const saved = core.recordAssessment(core.readProgress(), core.assessmentProgressKey(stage), {
            correct, total: stage.questions.length,
            mistakes: mistakes.map(question => ({
              form: question.form || question.expected,
              french: question.french || question.prompt
            }))
          });
          const persisted = core.saveProgress(saved);
          stageHost.append(element("p", "academy-assessment-result",
            "Résultat : " + correct + " / " + stage.questions.length + " (" + score + " %). " +
            (score >= stage.threshold
              ? "Étape réussie. La suivante est maintenant accessible."
              : "Le seuil est de " + stage.threshold + " %. Révisez puis recommencez cette étape.") +
            (persisted ? " Progression enregistrée sur cet appareil." : " Enregistrement local indisponible.")));
          const retry = element("button", "btn-secondary", "Actualiser les étapes");
          retry.type = "button";
          retry.addEventListener("click", () => {
            panel.dataset.mounted = "false";
            mountProgressiveAssessment();
          });
          stageHost.append(retry);
          return;
        }
        const question = stage.questions[index];
        stageHost.append(element("p", "academy-assessment-count",
          "Question " + (index + 1) + " / " + stage.questions.length));
        stageHost.append(element("p", "academy-assessment-label", question.label));
        stageHost.append(element("p", "academy-assessment-prompt", question.prompt));
        const feedback = element("p", "academy-assessment-feedback");
        feedback.setAttribute("aria-live", "polite");
        stageHost.append(feedback);
        const choices = element("div", "academy-assessment-choices");
        question.options.forEach(option => {
          const button = element("button", "btn-secondary", option);
          button.type = "button";
          button.addEventListener("click", () => {
            choices.querySelectorAll("button").forEach(control => { control.disabled = true; });
            const isCorrect = core.grade(option, question.expected);
            if (isCorrect) correct += 1;
            else mistakes.push(question);
            feedback.textContent = isCorrect
              ? "Bonne réponse."
              : "Réponse attendue : " + question.expected;
            const next = element("button", "btn-secondary", index + 1 === stage.questions.length ? "Terminer l’évaluation" : "Question suivante");
            next.type = "button";
            next.addEventListener("click", () => { index += 1; render(); });
            stageHost.append(next);
          });
          choices.append(button);
        });
        stageHost.append(choices);
      }
      render();
    });
  }

  function enhance() {
    renderCurriculumOverview();
    mountProgressiveAssessment();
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
          return !element?.closest(".academy-curriculum-progress")
            && !element?.closest(".academy-progressive-assessment");
        });
        if (hasExternalMutation) enhance();
      });
      observer.observe(host, { childList: true, subtree: true });
    }
    enhance();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", observeLessons, { once: true });
  else observeLessons();
  document.addEventListener("click", event => {
    if (event.target.closest("[data-curriculum-lesson]")) {
      // L'écouteur de l'Académie met d'abord à jour le détail pendant la phase
      // de propagation sur #academy-lessons ; ce rappel intervient ensuite.
      enhance();
    }
  });
})();
