const assert = require("node:assert/strict");
const academy = require("../academy.js");

const proof = form => form === "noxo" ? { rank: 4, level: "referent" }
  : form === "mot-a-verifier" ? { rank: 2, level: "review" }
  : { rank: 3, level: "corpus" };

const lessons = academy.buildLessons([
  { soninke: "ji", francais: "eau", categorie: "nom" },
  { soninke: "daga", francais: "aller", categorie: "verbe" },
  { soninke: "xarannaana", francais: "enseignant", categorie: "nom" },
  { soninke: "mot-a-verifier", francais: "à vérifier", categorie: "nom" },
  { soninke: "ji", francais: "eau", categorie: "nom" },
  { soninke: "noxo", francais: "ventre", categorie: "nom" },
], proof);

assert.equal(lessons.length, 5);
assert(lessons[0].items.some(item => item.form === "ji"), "Les formes courtes attestées sont au niveau débutant");
assert(!lessons.flatMap(lesson => lesson.items).some(item => item.form === "mot-a-verifier"),
  "Une forme à vérifier ne doit pas être enseignée comme acquise");
assert.equal(lessons.flatMap(lesson => lesson.items).filter(item => item.form === "ji").length, 1,
  "Les doublons lexicaux doivent être éliminés");
assert.equal(academy.gradeAnswer(" Eau ", "eau"), true);
assert.equal(academy.gradeAnswer("eaux", "eau"), false);
assert.equal(academy.audioCoverage("mot", () => false, () => false, () => false), "indisponible");
assert.equal(academy.audioCoverage("mot", () => true, () => false, () => false), "exact");
assert.equal(academy.audioCoverage("expression", () => false, () => true, () => false), "segments-complets");
assert.equal(academy.audioCoverage("expression", () => false, () => false, () => true), "segments-partiels");
assert.equal(academy.audioInstruction("listen", "exact"), "Écoutez attentivement l’enregistrement audio de référence.");
assert.equal(academy.audioInstruction("repeat", "exact"), "Écoutez l’enregistrement audio de référence, puis répétez à voix haute.");
assert.equal(academy.audioInstruction("listen", "segments-complets"), "Écoutez attentivement les segments audio de référence, dans l’ordre.");
assert.equal(academy.audioInstruction("repeat", "segments-complets"), "Écoutez les segments audio de référence, dans l’ordre, puis répétez à voix haute.");
assert.equal(academy.audioInstruction("listen", "segments-partiels"), "Écoutez attentivement les segments audio disponibles (lecture partielle uniquement).");
assert.equal(academy.audioInstruction("repeat", "segments-partiels"), "Écoutez les segments audio disponibles (lecture partielle uniquement), puis répétez à voix haute.");

assert.equal(academy.classifyEntry({ soninke: "i", categorie: "pronom_personnel" }), "debutant");
assert.equal(academy.classifyEntry({ soninke: "ji", categorie: "nom" }), "debutant");
assert.equal(academy.classifyEntry({ soninke: "xarannaana", categorie: "nom" }), "elementaire");
assert.equal(academy.classifyEntry({ soninke: "forme", categorie: "adverbe" }), "intermediaire");
assert.equal(academy.classifyEntry({ soninke: "an wouydiom", categorie: "expression" }), "avance");
assert.equal(academy.classifyEntry({ soninke: "phrase de quatre mots", categorie: "expression" }), "maitrise");


const activityItem = { form: "an wouydiom", french: "bonjour", category: "expression" };
assert.deepEqual(academy.availableActivities(activityItem, "indisponible"),
  ["recognize", "translate", "write", "construct"],
  "Sans audio, les activités écrites restent disponibles mais l'écoute et la répétition sont masquées");
assert.deepEqual(academy.availableActivities(activityItem, "segments-partiels"),
  ["recognize", "translate", "write", "construct"],
  "Des segments incomplets ne doivent pas être présentés comme l’enregistrement de toute la forme");
assert.deepEqual(academy.availableActivities(activityItem, "exact"),
  ["listen", "repeat", "recognize", "translate", "write", "construct"]);
assert.equal(academy.createActivity(activityItem, "listen"), null,
  "L'écoute ne doit jamais être proposée sans couverture audio vérifiée");
assert.equal(academy.createActivity(activityItem, "listen", [], "exact").requiresReferenceAudio, true);
assert.equal(academy.createActivity(activityItem, "repeat", [], "segments-partiels"), null,
  "La répétition de toute l’expression exige une couverture audio complète");
assert.deepEqual(academy.buildActivities(activityItem, "indisponible").map(activity => activity.type),
  ["translate", "write", "construct"],
  "Sans deux traductions distinctes, aucun QCM de reconnaissance ne doit être généré");
assert.deepEqual(academy.buildActivities(activityItem, "segments-partiels").map(activity => activity.type),
  ["translate", "write", "construct"],
  "Une couverture audio partielle ne rend pas un QCM possible sans distracteurs distincts");
assert.deepEqual(academy.buildActivities(activityItem, "exact", ["merci", "salut"]).map(activity => activity.type),
  ["listen", "repeat", "recognize", "translate", "write", "construct"]);
assert.equal(academy.buildActivities(activityItem, "exact", ["merci", "salut"])
  .find(activity => activity.type === "recognize").options.length, 3);
assert.equal(academy.createActivity(activityItem, "recognize", ["bonjour", "merci"]).options.length, 2);
assert.equal(academy.createActivity(activityItem, "recognize", ["bonjour", " BONJOUR "]), null,
  "Les choix équivalents après normalisation ne doivent pas créer un faux QCM");
assert.equal(academy.createActivity(activityItem, "recognize", ["bonjour"]), null,
  "Un QCM à choix unique ne doit pas être proposé");
assert.equal(academy.createActivity(activityItem, "recognize", ["merci"]), null,
  "Un QCM sans réponse issue du corpus ne doit pas être créé");
assert.equal(academy.gradeActivity("write", "an wouydiom", activityItem), true);
assert.equal(academy.gradeActivity("translate", "bonjour", activityItem), true);
assert.equal(academy.gradeActivity("construct", "an wouydiom", activityItem), true);
assert.equal(academy.gradeActivity("repeat", "an wouydiom", activityItem), null,
  "La répétition orale ne reçoit pas de validation automatique");
assert.deepEqual(academy.availableActivities({ form: "ji", french: "eau" }, "indisponible"),
  ["recognize", "translate", "write"],
  "La reconstruction n'est proposée que pour une forme composée attestée");

assert.equal(academy.BEGINNER_CURRICULUM.length, 29,
  "Le niveau débutant doit proposer un parcours progressif complet");
assert.deepEqual(academy.BEGINNER_CURRICULUM.map(lesson => lesson.order),
  Array.from({ length: 29 }, (_, index) => index + 1),
  "Les leçons débutant doivent être ordonnées sans rupture");
assert.ok(academy.BEGINNER_CURRICULUM.every(lesson =>
  lesson.id && lesson.title && lesson.objective && lesson.skill),
  "Chaque leçon doit avoir un objectif pédagogique explicite");
assert.ok(academy.BEGINNER_CURRICULUM.some(lesson => lesson.id === "greetings"));
assert.ok(academy.BEGINNER_CURRICULUM.some(lesson => lesson.id === "sentence-order"));
assert.ok(academy.BEGINNER_CURRICULUM.some(lesson => lesson.id === "negation"));
assert.ok(academy.BEGINNER_CURRICULUM.some(lesson => lesson.id === "dialogue"));
assert.ok(academy.BEGINNER_CURRICULUM.every(lesson =>
  Array.isArray(lesson.terms) && typeof lesson.categoryPattern === "string"),
  "Chaque leçon doit définir ses critères de rattachement au corpus");
assert.ok(academy.BEGINNER_CURRICULUM.every(lesson =>
  Array.isArray(lesson.guide) && lesson.guide.length === 3
  && lesson.guide.every(section => typeof section === "string" && section.length > 20)),
  "Chaque leçon doit disposer d'un objectif de travail, d'étapes et d'un critère de réussite");
assert.equal(academy.BEGINNER_CURRICULUM.filter(lesson => lesson.guide).length, 29,
  "Les 29 leçons débutant doivent être accompagnées d'un guide pédagogique");
const familyLesson = academy.BEGINNER_CURRICULUM.find(lesson => lesson.id === "family");
assert.deepEqual(
  academy.matchCurriculumItems(familyLesson, [
    { form: "x", french: "mère", category: "nom" },
    { form: "y", french: "rivière", category: "nom" },
    { form: "z", french: "kinship term", category: "membre_famille" }
  ]).map(item => item.form),
  ["x", "z"],
  "Une leçon thématique ne doit afficher que les entrées correspondant à son thème");
assert.deepEqual(academy.matchCurriculumItems(null, []), []);
const pronounLesson = academy.BEGINNER_CURRICULUM.find(lesson => lesson.id === "pronouns");
assert.deepEqual(
  academy.matchCurriculumItems(pronounLesson, [
    { form: "p", french: "personal subject marker", category: "pronom_personnel" },
    { form: "q", french: "household item", category: "nom" }
  ]).map(item => item.form),
  ["p"],
  "Les catégories normalisées doivent être reconnues sans dépendre de la traduction");



const foundations = academy.FOUNDATION_MODULES;
assert.equal(foundations.find(module => module.id === "alphabet").vowels.length, 5);
assert.equal(foundations.find(module => module.id === "alphabet").consonants.length, 21);
assert.equal(foundations.find(module => module.id === "alphabet").sounds.length, 26,
  "Chaque lettre doit avoir un repère de prononciation");
assert.ok(foundations.find(module => module.id === "alphabet").sounds.every(row => row.length === 4 && row[2] && row[3]),
  "Chaque lettre doit avoir un exemple soninké et son sens");
assert.equal(foundations.find(module => module.id === "alphabet").vowels.length
  + foundations.find(module => module.id === "alphabet").consonants.length, 26,
  "L’alphabet de référence comporte 26 lettres");
assert.deepEqual(foundations.find(module => module.id === "pronouns").shortSeries.map(item => item.form),
  ["n", "an", "a", "o", "xa", "i"]);
assert.equal(foundations.find(module => module.id === "names").examples[1].form, "N toxo …");
assert.deepEqual(foundations.find(module => module.id === "names").vocabulary.map(item => item.form), ["toxo", "janmu"]);
assert.deepEqual(foundations.find(module => module.id === "numbers").numbers.map(item => item.value),
  ["1", "2", "3", "4", "5", "10", "20", "40", "60", "100", "200", "1 000"],
  "La progression numérique ne doit pas inventer les nombres manquants");

console.log("Academy tests: OK");

assert.deepEqual(academy.LEVELS, ["debutant", "elementaire", "intermediaire", "avance", "maitrise"]);
for (const level of academy.LEVELS.slice(1)) {
  const units = academy.LEVEL_CURRICULA[level];
  assert.ok(Array.isArray(units) && units.length >= 7,
    `Le niveau ${level} doit avoir une feuille de route d'au moins sept unités`);
  assert.ok(units.every(unit => unit.length === 5 && unit.every(value => typeof value === "string" || Array.isArray(value))),
    `Chaque unité ${level} doit avoir un identifiant, un titre, un objectif et des critères de rattachement`);
  assert.equal(new Set(units.map(unit => unit[0])).size, units.length,
    `Les identifiants des unités ${level} doivent être uniques`);
}
assert.ok(academy.LEVEL_CURRICULA.elementaire.some(unit => unit[0] === "daily-life"));
assert.ok(academy.LEVEL_CURRICULA.intermediaire.some(unit => unit[0] === "verb-system"));
assert.ok(academy.LEVEL_CURRICULA.avance.some(unit => unit[0] === "complex-syntax"));
assert.ok(academy.LEVEL_CURRICULA.maitrise.some(unit => unit[0] === "variation"));
assert.deepEqual(
  academy.matchCurriculumItems(
    { terms: ["famille"], categoryPattern: "membre_famille" },
    [{ form: "x", french: "mère", category: "nom" }, { form: "y", french: "eau", category: "nom" }]
  ).map(item => item.form),
  ["x"],
  "Les unités des niveaux supérieurs doivent pouvoir relier les formes du corpus à un thème"
);
