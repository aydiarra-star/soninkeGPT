const assert = require("node:assert/strict");
const practice = require("../academy-practice.js");

assert.equal(practice.normalize("  ÉCOLE   "), "école");
assert.equal(practice.grade(" EAU ", "eau"), true);
assert.equal(practice.grade("eaux", "eau"), false);
assert.equal(practice.grade("ŋ", "n"), false,
  "Les lettres soninkées distinctives ne doivent pas être normalisées entre elles");

const choiceQuestions = practice.buildQuestions([
  { form: "ji", french: "eau" },
  { form: "daga", french: "aller" },
  { form: "sire", french: "bon" },
  { form: "goli", french: "travail" }
]);
const tapChoices = practice.buildChoiceOptions(choiceQuestions, choiceQuestions[0], 0, 4);
assert.equal(tapChoices.length, 4);
assert.ok(tapChoices.includes("eau"));
assert.equal(new Set(tapChoices.map(practice.normalize)).size, tapChoices.length,
  "Les choix tactiles doivent être uniques.");
assert.deepEqual(practice.buildChoiceOptions(choiceQuestions, {
  type: "to-french", expected: "introuvable"
}, 0, 4).includes("introuvable"), true,
  "La réponse attendue doit toujours rester parmi les choix.");
assert.deepEqual(practice.buildChoiceOptions([], choiceQuestions[0]), [],
  "Sans distracteurs attestés, l'interface doit proposer la réponse écrite.");

const questions = practice.buildQuestions([
  { form: "ji", french: "eau" },
  { form: "daga", french: "aller" },
  { form: "ji", french: "eau" },
  { form: "", french: "entrée vide" },
  { form: "x", french: "" }
]);
assert.deepEqual(questions.map(question => question.type),
  ["to-french", "to-soninke", "to-french", "to-soninke"]);
assert.deepEqual(questions.slice(0, 2).map(question => question.expected), ["eau", "ji"]);
assert.equal(practice.buildQuestions([], 10).length, 0);
assert.equal(practice.buildQuestions([{ form: "mot", french: "mot" }], 1).length, 2);
const shuffledAnswerPositions = practice.buildProgressiveAssessments([
  { id: "alphabet", sounds: [
    ["a", "a", "Alla", "Dieu"], ["ɲ", "gn / ny", "ɲogome", "chameau"],
    ["ŋ", "ng", "fanŋe", "fleuve"], ["b", "b", "barama", "marmite"]
  ] },
  { id: "numbers", numbers: [
    { value: "1", forms: ["baane"], french: "un" },
    { value: "2", forms: ["fillo"], french: "deux" },
    { value: "3", forms: ["fixture-three"], french: "trois" }
  ] }
]).flatMap(stage => stage.questions).map(question =>
  question.options.findIndex(option => option === question.expected));
assert.ok(shuffledAnswerPositions.some(position => position > 0),
  "La bonne réponse ne doit pas toujours apparaître en première position.");
const ambiguousQuestions = practice.buildQuestions([
  { form: "saxa", french: "marché" },
  { form: "jaati", french: "marché" },
  { form: "kutu", french: "boîte" },
  { form: "futu", french: "sac" }
]);
assert.deepEqual(ambiguousQuestions.map(question => question.prompt),
  ["kutu", "boîte", "futu", "sac"],
  "Les traductions françaises ambiguës sont exclues des deux sens de l'exercice.");
assert.equal(practice.buildQuestions([
  { form: "saxa", french: "marché" },
  { form: "jaati", french: "marché" }
]).length, 0,
  "Aucune question de traduction inverse ne doit choisir arbitrairement entre deux formes.");

const foundations = [
  { id: "alphabet", sounds: [
    ["a", "a", "Alla", "Dieu"], ["ɲ", "gn / ny", "ɲogome", "chameau"],
    ["ŋ", "ng", "fanŋe", "fleuve"], ["b", "b", "barama", "marmite"]
  ] },
  { id: "numbers", numbers: [
    { value: "0", forms: ["xafu", "duuro"], french: "zéro", status: "à confirmer" },
    { value: "1", forms: ["baane"], french: "un" },
    { value: "2", forms: ["fillo"], variants: ["filli", "hillo"], french: "deux" },
    { value: "100", forms: ["kame"], variants: ["keme"], french: "cent" }
  ] }
];
const stages = practice.buildProgressiveAssessments(foundations, {
  numberSampleSize: 10, finalAlphabetSize: 2, finalNumberSize: 4
});
assert.deepEqual(stages.map(stage => stage.id), ["alphabet", "numbers", "final"]);
assert.equal(stages[0].questions.length, 4,
  "L’évaluation alphabétique utilise les exemples déjà associés aux graphèmes.");
assert.ok(stages[0].questions.every(question =>
  question.options.includes(question.expected) && question.options.length >= 2));
assert.ok(stages[0].questions.some(question => question.expected === "ɲ"));
assert.ok(stages[0].questions.some(question => question.expected === "ŋ"),
  "ɲ et ŋ restent deux réponses distinctes.");
assert.equal(stages[1].questions.length, 6,
  "Deux directions d’association sont générées pour chaque nombre admissible.");
assert.ok(stages[1].questions.every(question => !question.prompt.includes("zéro")
  && !question.expected.includes("xafu") && !question.expected.includes("duuro")),
  "Le zéro non confirmé reste exclu des évaluations.");
assert.ok(stages[1].questions.every(question =>
  question.expected !== "filli" && question.expected !== "hillo" && question.expected !== "keme"),
  "Les variantes ne remplacent jamais la forme principale dans le corrigé.");
assert.equal(stages[2].questions.length, 6);
assert.deepEqual(practice.buildProgressiveAssessments([]), [],
  "Aucune évaluation ne doit être fabriquée en l’absence de fiches de référence.");
assert.deepEqual(practice.buildProgressiveAssessments([
  { id: "numbers", numbers: foundations[1].numbers }
]).map(stage => stage.id), [],
  "La numération ne doit pas être proposée si l'étape alphabet manque.");
assert.deepEqual(practice.buildProgressiveAssessments([
  { id: "alphabet", sounds: foundations[0].sounds }
]).map(stage => stage.id), ["alphabet"],
  "Le bilan et les niveaux suivants restent bloqués tant que la numération n'est pas évaluable.");

console.log("academy-practice: tests passed");

const storageData = new Map();
const storage = {
  getItem(key) { return storageData.has(key) ? storageData.get(key) : null; },
  setItem(key, value) { storageData.set(key, value); }
};
assert.deepEqual(practice.readProgress(storage), {});
const first = practice.recordAssessment({}, "alphabet-vowels", {
  correct: 7, total: 10, mistakes: [{ form: "ɲa", french: "..." }]
});
assert.equal(first["alphabet-vowels"].attempts, 1);
assert.equal(first["alphabet-vowels"].lastScore, 70);
assert.equal(first["alphabet-vowels"].bestScore, 70);
assert.equal(first["alphabet-vowels"].mistakes[0].form, "ɲa");
const second = practice.recordAssessment(first, "alphabet-vowels", {
  correct: 9, total: 10, mistakes: []
});
assert.equal(second["alphabet-vowels"].attempts, 2);
assert.equal(second["alphabet-vowels"].lastScore, 90);
assert.equal(second["alphabet-vowels"].bestScore, 90);
const third = practice.recordAssessment(second, "alphabet-vowels", {
  correct: 6, total: 10, mistakes: []
});
assert.equal(third["alphabet-vowels"].bestScore, 90,
  "Le meilleur résultat ne doit pas diminuer");
assert.equal(practice.saveProgress(third, storage), true);
assert.equal(practice.readProgress(storage)["alphabet-vowels"].attempts, 3);
assert.deepEqual(practice.recordAssessment(third, "", {correct: 1,total: 1}), third);

const summary = practice.summarizeCurriculumProgress([
  { id: "alphabet", availableForms: 4 },
  { id: "names", availableForms: 2 },
  { id: "empty", availableForms: 0 },
  { id: "numbers", availableForms: 3 }
], {
  alphabet: { attempts: 2, bestScore: 90 },
  names: { attempts: 1, bestScore: 70 },
  empty: { attempts: 5, bestScore: 100 },
  numbers: { attempts: 1, bestScore: 80 }
});
assert.deepEqual(summary, {
  eligible: 3, assessed: 3, mastered: 2, threshold: 80, percent: 67
});
assert.deepEqual(practice.summarizeCurriculumProgress([
  { id: "empty", availableForms: 0 }
], {}), {
  eligible: 0, assessed: 0, mastered: 0, threshold: 80, percent: 0
});

const levelStages = practice.buildProgressiveAssessments(foundations, {
  levelSampleSize: 5,
  levelLessons: [
    { id: "elementaire", items: [
      { form: "kutu", french: "boîte" },
      { form: "futu", french: "sac" },
      { form: "kutu", french: "boîte" },
      { form: "saxa", french: "marché" },
      { form: "jaati", french: "marché" },
      { form: "wutu", french: "faire" }
    ] },
    { id: "intermediaire", items: [
      { form: "dema", french: "partir" },
      { form: "wuru", french: "courir" },
      { form: "safa", french: "laver" }
    ] },
    { id: "avance", items: [
      { form: "soro", french: "chemin" },
      { form: "gana", french: "travail" },
      { form: "fanta", french: "chercher" }
    ] },
    { id: "maitrise", items: [
      { form: "kille", french: "protéger" },
      { form: "yille", french: "construire" },
      { form: "sille", french: "répondre" }
    ] }
  ]
});
assert.deepEqual(levelStages.slice(3).map(stage => stage.id),
  ["elementaire-lexique", "intermediaire-lexique", "avance-lexique", "maitrise-lexique"]);
const elementary = levelStages[3];
assert.equal(elementary.questions.length, 6,
  "Les traductions françaises ambiguës (deux formes pour « marché ») sont exclues.");
assert.ok(elementary.questions.every(question =>
  question.options.length >= 2 && question.options.includes(question.expected)));
assert.ok(elementary.questions.every(question => question.source === "elementaire"));
assert.equal(levelStages[4].questions.length, 6);
assert.ok(levelStages[4].questions.every(question => question.source === "intermediaire"));
assert.equal(levelStages[5].questions.length, 6);
assert.ok(levelStages[5].questions.every(question => question.source === "avance"));
assert.equal(levelStages[6].questions.length, 6);
assert.ok(levelStages[6].questions.every(question => question.source === "maitrise"));
assert.match(levelStages[5].title, /Avancé/);
assert.match(levelStages[6].title, /Maîtrise/);
const masteryWithoutPrerequisites = practice.buildProgressiveAssessments(foundations, {
  levelLessons: [
    { id: "maitrise", items: [
      { form: "fixture-a", french: "sens A" },
      { form: "fixture-b", french: "sens B" },
      { form: "fixture-c", french: "sens C" }
    ] }
  ]
});
assert.deepEqual(masteryWithoutPrerequisites.map(stage => stage.id),
  ["alphabet", "numbers", "final"],
  "Maîtrise ne doit pas être accessible si les niveaux lexicaux précédents ne sont pas évaluables.");
const lexicalLevelsWithoutBeginnerFinal = practice.buildProgressiveAssessments([
  { id: "alphabet", sounds: foundations[0].sounds }
], {
  levelLessons: [{ id: "elementaire", items: [
    { form: "fixture-m", french: "sens M" },
    { form: "fixture-n", french: "sens N" },
    { form: "fixture-o", french: "sens O" }
  ] }]
});
assert.deepEqual(lexicalLevelsWithoutBeginnerFinal.map(stage => stage.id), ["alphabet"],
  "Aucun niveau lexical ne doit s'ouvrir avant le bilan complet du niveau débutant.");
const advancedWithoutIntermediate = practice.buildProgressiveAssessments(foundations, {
  levelLessons: [
    { id: "elementaire", items: [
      { form: "fixture-d", french: "sens D" },
      { form: "fixture-e", french: "sens E" },
      { form: "fixture-f", french: "sens F" }
    ] },
    { id: "avance", items: [
      { form: "fixture-g", french: "sens G" },
      { form: "fixture-h", french: "sens H" },
      { form: "fixture-i", french: "sens I" }
    ] },
    { id: "maitrise", items: [
      { form: "fixture-j", french: "sens J" },
      { form: "fixture-k", french: "sens K" },
      { form: "fixture-l", french: "sens L" }
    ] }
  ]
});
assert.deepEqual(advancedWithoutIntermediate.map(stage => stage.id),
  ["alphabet", "numbers", "final", "elementaire-lexique"],
  "Avancé et Maîtrise restent verrouillés si l’Intermédiaire n’a pas de contenu évaluable.");
assert.deepEqual(practice.buildProgressiveAssessments(foundations, {
  levelLessons: [{ id: "elementaire", items: [
    { form: "mot", french: "sens" },
    { form: "autre", french: "sens" }
  ] }]
}).map(stage => stage.id), ["alphabet", "numbers", "final"],
  "Aucune évaluation lexicale n’est créée lorsque les traductions ne permettent pas un choix non ambigu.");


const versionedStage = {
  id: "alphabet",
  questions: [{ id: "g:a", prompt: "Quel graphème ?", expected: "a", options: ["a", "b"] }]
};
const firstProgressKey = practice.assessmentProgressKey(versionedStage);
assert.ok(firstProgressKey.startsWith("beginner-stage:alphabet:"));
assert.equal(firstProgressKey, practice.assessmentProgressKey(versionedStage),
  "La même version du questionnaire doit produire une clé stable.");
assert.notEqual(firstProgressKey, practice.assessmentProgressKey({
  ...versionedStage,
  questions: [{ ...versionedStage.questions[0], expected: "b" }]
}), "Une modification du corrigé doit invalider l'ancienne progression.");
assert.notEqual(firstProgressKey, practice.assessmentProgressKey({
  ...versionedStage,
  questions: [{ ...versionedStage.questions[0], options: ["a", "c"] }]
}), "Une modification des choix doit invalider l'ancienne progression.");

assert.notEqual(firstProgressKey, practice.assessmentProgressKey({
  ...versionedStage,
  threshold: 90
}), "Une modification du seuil de réussite doit invalider l’ancienne progression.");


// Contrôle de cohérence des fondations réellement publiées dans l'Académie.
// Ces assertions vérifient la structure du référentiel ; elles ne remplacent
// pas une validation linguistique humaine des exemples et des prononciations.
const academy = require("../academy.js");
const publishedAlphabet = academy.FOUNDATION_MODULES.find(module => module.id === "alphabet");
assert.ok(publishedAlphabet, "Le module Alphabet doit être présent.");
assert.equal(publishedAlphabet.vowels.length, 5);
assert.equal(publishedAlphabet.consonants.length, 21);
const publishedGraphemes = [...publishedAlphabet.vowels, ...publishedAlphabet.consonants];
assert.equal(new Set(publishedGraphemes).size, 26,
  "Les 26 graphèmes de référence doivent être distincts.");
assert.equal(publishedAlphabet.sounds.length, 26,
  "Chaque graphème doit disposer d'une ligne de référence.");
assert.deepEqual(
  publishedAlphabet.sounds.map(row => row[0]).sort(),
  publishedGraphemes.slice().sort(),
  "Les exemples doivent couvrir exactement les graphèmes déclarés."
);
assert.ok(publishedAlphabet.sounds.every(row =>
  Array.isArray(row) && row.length >= 4 && String(row[2]).includes(String(row[0]))),
  "Chaque ligne doit conserver son exemple de référence associé au graphème.");
assert.ok(!publishedGraphemes.includes("v") && !publishedGraphemes.includes("z"),
  "Les lettres v et z ne doivent pas être ajoutées à cet alphabet de référence.");

const publishedNumbers = academy.FOUNDATION_MODULES.find(module => module.id === "numbers");
assert.ok(publishedNumbers && publishedNumbers.numbers.length > 0,
  "Le module de numération doit être présent.");
const confirmedNumberRows = publishedNumbers.numbers.filter(item =>
  item && item.value && item.french && Array.isArray(item.forms) && item.forms[0]
  && !/confirmer|exclu/i.test(String(item.status || "")));
assert.ok(confirmedNumberRows.length > 0);
assert.ok(!confirmedNumberRows.some(item => item.value === "0"),
  "Le zéro non confirmé ne doit jamais entrer dans la liste des nombres évaluables.");
assert.equal(new Set(confirmedNumberRows.map(item => String(item.value))).size,
  confirmedNumberRows.length,
  "Une valeur numérique ne doit apparaître qu'une fois dans le référentiel évalué.");
const publishedStages = practice.buildProgressiveAssessments(academy.FOUNDATION_MODULES, {
  numberSampleSize: 100,
  finalAlphabetSize: 100,
  finalNumberSize: 100
});
assert.deepEqual(publishedStages.slice(0, 3).map(stage => stage.id),
  ["alphabet", "numbers", "final"]);
const publishedNumberStage = publishedStages.find(stage => stage.id === "numbers");
const expectedPrimaryForms = new Set(confirmedNumberRows.map(item => String(item.forms[0])));
assert.deepEqual(
  new Set(publishedNumberStage.questions.filter(question => question.source === "numbers"
    && question.id.startsWith("nombre-forme:")).map(question => question.expected)),
  expectedPrimaryForms,
  "L'évaluation de numération doit utiliser chaque forme principale confirmée, sans substituer les variantes."
);
assert.ok(publishedNumberStage.questions.every(question =>
  !question.prompt.includes("zéro") && !/xafu|duuro/.test(question.expected)),
  "Les formes du zéro en attente de confirmation doivent rester hors des évaluations.");
