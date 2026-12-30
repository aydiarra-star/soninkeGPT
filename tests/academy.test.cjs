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
assert(!lessons[0].items.some(item => item.form === "ji"),
  "Une forme courte ne suffit pas à justifier son classement Débutant");
assert(lessons[1].items.some(item => item.form === "ji"),
  "Une entrée nominale sans niveau pédagogique explicite reste Élémentaire par prudence");
assert(!lessons.flatMap(lesson => lesson.items).some(item => item.form === "mot-a-verifier"),
  "Une forme à vérifier ne doit pas être enseignée comme acquise");
assert.equal(lessons.flatMap(lesson => lesson.items).filter(item => item.form === "ji").length, 1,
  "Les répétitions du même lemme et du même sens doivent être éliminées");

const homonymLessons = academy.buildLessons([
  { soninke: "taga", francais: "bâtir", categorie: "verbe", statut: "valide_par_referent_linguistique" },
  { soninke: "taga", francais: "construire", categorie: "verbe", statut: "valide_par_referent_linguistique" },
  { soninke: "taga", francais: "bâtir", categorie: "verbe", statut: "valide_par_referent_linguistique" }
], proof);
assert.deepEqual(
  homonymLessons.flatMap(lesson => lesson.items).filter(item => item.form === "taga").map(item => item.french),
  ["bâtir", "construire"],
  "L'Académie doit conserver les sens distincts d'un homonyme et dédupliquer seulement les répétitions identiques."
);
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
assert.equal(academy.classifyEntry({ soninke: "ji", categorie: "nom" }), "elementaire",
  "La longueur d'un mot ne constitue pas un critère de difficulté pédagogique");
assert.equal(academy.classifyEntry({ soninke: "xarannaana", categorie: "nom" }), "elementaire");
assert.equal(academy.classifyEntry({ soninke: "forme", categorie: "adverbe" }), "intermediaire");
assert.equal(academy.classifyEntry({ soninke: "an wouydiom", categorie: "expression" }), "elementaire",
  "Une expression ne devient pas avancée sur sa seule longueur ou catégorie.");
assert.equal(academy.classifyEntry({ soninke: "phrase de quatre mots", categorie: "expression" }), "elementaire",
  "Une phrase longue ne devient pas maîtrise sans validation pédagogique explicite.");
assert.equal(academy.classifyEntry({ soninke: "expression attestée", categorie: "expression", niveau: "avance" }), "elementaire",
  "Une déclaration de niveau non inscrite au registre ne débloque pas Avancé.");
assert.equal(academy.classifyEntry({ soninke: "proverbe attesté", categorie: "proverbe", niveau_academie: "maitrise" }), "elementaire",
  "Une déclaration de niveau non inscrite au registre ne débloque pas Maîtrise.");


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
  academy.matchCurriculumItems({ id: "unlisted-family", terms: ["mère"], categoryPattern: "membre famille" }, [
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
assert.deepEqual(academy.BEGINNER_CURRICULUM.slice(0, 4).map(lesson => lesson.id),
  ["alphabet-vowels", "alphabet-consonants", "syllables", "length-tone"],
  "Le niveau débutant commence bien par l’apprentissage complet de l’alphabet et de la lecture");
assert.match(foundations.find(module => module.id === "alphabet").note, /ɲ.*ŋ.*ñ|ɲ.*ñ.*ŋ/,
  "La fiche alphabet doit distinguer ɲ et ŋ et expliquer la notation ñ");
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
const numberModule = foundations.find(module => module.id === "numbers");
assert.deepEqual(numberModule.numbers.slice(0, 10).map(item => item.value),
  ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]);
assert.ok(["11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "30", "40", "50", "60", "70", "80", "90", "100", "200", "300", "400", "500", "600", "700", "800", "900", "1 000", "2 000"]
  .every(value => numberModule.numbers.some(item => item.value === value)),
  "Le programme couvre les unités, nombres composés, dizaines, centaines et milliers documentés");
assert.equal(numberModule.numbers.find(item => item.value === "0").status, "à confirmer",
  "Le zéro ne doit pas être évalué avant clarification des formes xafu et duuro");
assert.equal(numberModule.compositionRules.length, 4);
assert.ok(numberModule.learningSequence.length >= 6);
assert.ok(numberModule.numbers.every(item => item.forms.length > 0 && item.french),
  "Chaque nombre affiché doit avoir une forme de référence et un sens");
assert.ok(numberModule.countingNote && numberModule.arithmeticNote,
  "Le programme distingue comptage concret et calcul numérique");
assert.deepEqual(numberModule.numbers.find(item => item.value === "2").variants, ["filli", "hillo"],
  "Les variantes sont conservées séparément de la forme de référence");


const grammarLessons = academy.GRAMMAR_LESSONS;
assert.equal(grammarLessons["sentence-order"].status, "available");
assert(grammarLessons["sentence-order"].models.some(model => model.form === "nke yi maro yigane kootasu"));
assert.equal(grammarLessons["action-time"].models.length, 4);
assert(grammarLessons["action-time"].models.some(model => model.form === "nke rini daga"));
assert(grammarLessons["action-time"].models.some(model => model.form === "nke fayi rini daga"));
assert(grammarLessons.negation.models.some(model => model.form === "maxa daga"));
assert(grammarLessons.negation.models.some(model => model.form === "anke n'ti rini daga"));
assert.equal(grammarLessons.questions.status, "pending");
assert.equal(grammarLessons.questions.models.length, 0);
assert.equal(grammarLessons.possession.status, "pending");
assert.equal(grammarLessons.pronouns.status, "pending",
  "Les divergences entre séries de pronoms doivent bloquer les exercices grammaticaux.");
assert(Object.values(grammarLessons).filter(lesson => lesson.status === "available")
  .every(lesson => lesson.models.length > 0 && lesson.models.every(model => model.form && model.french && model.note)),
  "Chaque leçon grammaticale ouverte doit s’appuyer sur des modèles complets et explicitement commentés.");

console.log("Academy tests: OK");


assert.deepEqual(academy.LEVEL_PATHWAYS.map(pathway => pathway.id),
  ["debutant", "elementaire", "intermediaire", "avance", "maitrise"],
  "Les cinq niveaux doivent avoir un parcours pédagogique défini");
assert.ok(academy.getLevelPathway("debutant").purpose);
assert.equal(academy.getLevelPathway("debutant").units.length, 6);
assert.equal(academy.getLevelPathway("debutant").skills.length, 4);
assert.ok(academy.getLevelPathway("debutant").successCriteria.length >= 3);
assert.ok(academy.LEVEL_PATHWAYS.every(pathway =>
  pathway.purpose && pathway.entry && pathway.completion
  && pathway.units.length >= 5 && pathway.skills.length >= 3
  && Array.isArray(pathway.successCriteria) && pathway.successCriteria.length >= 3),
  "Chaque niveau doit préciser son objectif, ses prérequis, ses séquences et ses critères de validation");
assert.equal(academy.getLevelPathway("elementaire").units.length, 6);
assert.equal(academy.getLevelPathway("intermediaire").skills.length, 4);
assert.equal(academy.getLevelPathway("avance").id, "avance");
assert.equal(academy.getLevelPathway("maitrise").id, "maitrise");
assert.equal(academy.getLevelPathway("inconnu"), null);


for (const status of [
  "non_resolu_a_documenter",
  "atteste_selon_referent_a_concilier",
  "variante_probable_non_validee",
  "forme_non_attestee_a_reexaminer",
  "hypothese_lexicale_a_valider"
]) {
  assert.equal(academy.academyEntryStatusEligible({ statut: status }), false,
    `Le statut ambigu ${status} doit rester hors du parcours apprenant.`);
}
assert.equal(academy.academyEntryStatusEligible({ statut: "valide_par_referent_linguistique" }), true);
assert.equal(academy.academyEntryStatusEligible({ statut: "fourni_par_referent" }), true);
assert.equal(academy.academyEntryStatusEligible({}), true,
  "Les entrées sans champ de statut gardent le contrôle par attestation existant.");
const ambiguousLessons = academy.buildLessons([
  { soninke: "Tange-golle", francais: "sens à documenter", categorie: "expression", statut: "non_resolu_a_documenter" },
  { soninke: "daga", francais: "aller", categorie: "verbe", statut: "valide_par_referent_linguistique" }
], proof);
assert(!ambiguousLessons.flatMap(lesson => lesson.items).some(item => item.form === "Tange-golle"));
assert(ambiguousLessons.flatMap(lesson => lesson.items).some(item => item.form === "daga"));
const missingStatusLessons = academy.buildLessons([
  { id: "SNK-LEX-MISSING-STATUS", soninke: "forme-sans-statut", francais: "sens de test", categorie: "nom" }
], proof);
assert(!missingStatusLessons.flatMap(lesson => lesson.items).some(item => item.form === "forme-sans-statut"),
  "Une ligne identifiée du lexique sans statut explicite ne doit pas devenir une leçon.");


// Correspondance thématique par mots entiers : « eau » ne correspond pas à « lieu ».
const foodLesson = academy.BEGINNER_CURRICULUM.find(lesson => lesson.id === "food");
const boundaryMatches = academy.matchCurriculumItems({ id: "unlisted-theme", terms: ["eau"], categoryPattern: "" }, [
  { form: "lieu-test", french: "lieu de rencontre", category: "nom" },
  { form: "eau-test", french: "eau", category: "nom" },
  { form: "repas-test", french: "repas d'accueil", category: "nom" }
]);
assert.deepEqual(boundaryMatches.map(item => item.form), ["eau-test"],
  "Le terme « eau » ne doit pas correspondre à la sous-chaîne de « lieu ».");

// Le parcours Débutant ne doit jamais mélanger les entrées des niveaux supérieurs.
const mixedLevelLessons = [
  { id: "debutant", items: [{ form: "forme-debutant", french: "sens débutant" }] },
  { id: "elementaire", items: [{ form: "forme-elementaire", french: "sens élémentaire" }] },
  { id: "intermediaire", items: [{ form: "forme-intermediaire", french: "sens intermédiaire" }] },
  { id: "avance", items: [{ form: "forme-avancee", french: "sens avancé" }] },
  { id: "maitrise", items: [{ form: "forme-maitrise", french: "sens maîtrise" }] }
];
assert.deepEqual(academy.getBeginnerCurriculumItems(mixedLevelLessons), [
  { form: "forme-debutant", french: "sens débutant" }
]);
assert.deepEqual(academy.getBeginnerCurriculumItems([
  { id: "elementaire", items: [{ form: "hors-niveau", french: "sens" }] }
]), [], "Aucune entrée d'un autre niveau ne doit alimenter le parcours Débutant.");

// Les fiches de vocabulaire utilisent des listes explicites de formes du corpus.
for (const id of ["people", "family", "home", "food", "market"]) {
  const lesson = academy.BEGINNER_CURRICULUM.find(item => item.id === id);
  const selected = academy.matchCurriculumItems(lesson, [
    { form: academy.CURRICULUM_FORM_SETS[id][0], french: "forme sélectionnée" },
    { form: "forme-hors-theme", french: "traduction proche" }
  ]);
  assert.equal(selected.length, 1, `La fiche ${id} doit respecter sa sélection de formes.`);
}
assert.equal(academy.audioGlossCompatible("le riz", "le riz"), true);
assert.equal(academy.audioGlossCompatible("boire", "boire, fumer"), true,
  "Une traduction lexicale exacte peut être accompagnée d'autres sens dans le gloss audio.");
assert.equal(academy.audioGlossCompatible("lait ; du lait", "le lait / le lien de parenté"), true,
  "Une variante de gloss contenant le sens lexical exact reste compatible.");
assert.equal(academy.audioGlossCompatible("manger", "être mangé / manger (être)"), false,
  "Un gloss qui présente une forme passive/ambiguë doit être vérifié.");
assert.equal(academy.audioGlossCompatible("marché", "lit, couchette"), false);
assert.equal(academy.audioGlossCompatible("voir", "bouillir, bouillonner"), false);
assert(academy.CURRICULUM_FORM_SETS.people.includes("lemine ke"));
assert(["bahaade", "bahe", "bojon"].every(form => academy.CURRICULUM_FORM_SETS.home.includes(form)));
assert(["bajungu", "xati ke"].every(form => academy.CURRICULUM_FORM_SETS.food.includes(form)));
assert.equal(academy.audioGlossCompatible("drap, couvre-lit", "drap, couvre-lit"), true);
assert.equal(academy.audioGlossCompatible("mil ou maïs bouilli", "mil ou maïs bouilli"), true);


// Les quatre niveaux supérieurs disposent chacun de dix unités structurées.
assert.deepEqual(academy.LEVELS, ["debutant", "elementaire", "intermediaire", "avance", "maitrise"]);
assert.deepEqual(academy.LEVELS.map(level => academy.LEVEL_LABELS[level]),
  ["Débutant", "Élémentaire", "Intermédiaire", "Avancé", "Maîtrise"],
  "Chaque niveau doit disposer d’un libellé français complet pour l’interface.");
for (const level of academy.LEVELS.slice(1)) {
  const units = academy.getLevelLessonPlan(level);
  assert.equal(units.length, 10, `Le niveau ${level} doit proposer dix unités détaillées`);
  assert.ok(units.every(unit => Array.isArray(unit) && unit.length === 5 && typeof unit[0] === "string" && unit[0].trim().length > 0 && unit.slice(1).every(value => typeof value === "string" && value.trim().length > 20)),
    `Chaque unité ${level} doit contenir objectif, contenu, activité et condition de validation`);
  const finalUnit = {
    elementaire: "Réemploi et bilan élémentaire",
    intermediaire: "Évaluation intégrée intermédiaire",
    avance: "Évaluation de compréhension avancée",
    maitrise: "Projet final de maîtrise"
  }[level];
  assert.ok(units.some(unit => unit[0] === finalUnit),
    `Le niveau ${level} doit inclure son évaluation de fin de parcours`);
  assert.ok(units.every(unit => !/exemple soninké inventé|phrase soninkée libre/i.test(unit.join(" "))),
    `Le programme ${level} ne doit pas introduire de contenu linguistique non validé`);
}
assert.equal(academy.getLevelLessonPlan("debutant").length, 0,
  "Le parcours débutant existant ne doit pas être remplacé par le nouveau programme");
assert.equal(academy.getLevelLessonPlan("niveau-inconnu").length, 0);


const registryEntry = { id: "fixture-level-001", soninke: "forme-fixture-longue", francais: "sens de test", categorie: "expression", statut: "valide_par_referent" };
const validAdvanced = {
  entryId: "fixture-level-001", level: "avance",
  status: "valide_par_referent", evidence: "Validation pédagogique de test",
  reviewedAt: "2026-12-21"
};
assert.equal(academy.classifyEntry(registryEntry), "elementaire");
assert.equal(academy.classifyEntry(registryEntry, { ...validAdvanced, status: "propose" }), "elementaire");
assert.equal(academy.classifyEntry(registryEntry, { ...validAdvanced, evidence: "" }), "elementaire");
assert.equal(academy.classifyEntry(registryEntry, { ...validAdvanced, entryId: "another-id" }), "elementaire");
assert.equal(academy.classifyEntry(registryEntry, validAdvanced), "avance");
assert.equal(academy.classifyEntry(registryEntry, { ...validAdvanced, reviewedAt: "2026-99-99" }), "elementaire",
  "Une date impossible ne doit pas valider une affectation pédagogique.");
assert.equal(academy.classifyEntry(registryEntry, { ...validAdvanced, reviewedAt: "2026-02-30" }), "elementaire",
  "Une date hors calendrier ne doit pas valider une affectation pédagogique.");
assert.equal(academy.classifyEntry({ ...registryEntry, id: "fixture-level-002" }, {
  ...validAdvanced, entryId: "fixture-level-002", level: "maitrise"
}), "maitrise");
assert.equal(academy.classifyEntry({ ...registryEntry, niveau_academie: "maitrise" }), "elementaire");
const registryLessons = academy.buildLessons([registryEntry], proof, {
  version: 1, assignments: [validAdvanced]
});
assert.equal(registryLessons.find(level => level.id === "avance").items[0].form,
  registryEntry.soninke);
assert.equal(academy.buildLessons([registryEntry], proof, {
  version: 1, assignments: [{ ...validAdvanced, status: "a_revoir" }]
}).find(level => level.id === "avance").items.length, 0);
assert.equal(academy.buildLessons([registryEntry], proof, {
  version: 1,
  assignments: [
    validAdvanced,
    { ...validAdvanced, level: "maitrise", evidence: "Autre décision contradictoire" }
  ]
}).find(level => level.id === "avance").items.length, 0,
  "Deux affectations pour le même identifiant doivent être bloquées, même si elles se contredisent.");


// La progression ne compte que les formes encore présentes dans le corpus actif.
const progressLessons = [
  { id: "debutant", items: [{ form: "Forme-A" }, { form: "Forme-B" }] },
  { id: "elementaire", items: [{ form: "Forme-A" }] },
  { id: "avance", items: [{ form: "Forme-C" }] }
];
const progressSummary = academy.getProgressSummary(progressLessons, [
  "debutant:forme-a", "elementaire:forme-a", "ancien-niveau:forme-z",
  "debutant:forme-b"
]);
assert.deepEqual(progressSummary, { done: 3, total: 4 },
  "Les formes acquises sont comptées par niveau et les anciennes entrées sont ignorées.");
assert.deepEqual(academy.getProgressSummary(progressLessons, []), { done: 0, total: 4 });
assert.deepEqual(academy.getProgressSummary([], ["debutant:forme-a"]), { done: 0, total: 0 });




// Suivi individuel des unités des quatre niveaux supérieurs.
// « Étudiée » est un marqueur personnel, pas une validation de compétence.
assert.equal(academy.levelUnitKey("elementaire", 0), "elementaire:0");
assert.equal(academy.levelUnitKey("elementaire", -1), null);
assert.equal(academy.levelUnitKey("inconnu", 0), null);
assert.deepEqual(academy.getLevelUnitProgress("elementaire", []),
  { total: 10, completed: 0, percent: 0 });
assert.deepEqual(academy.getLevelUnitProgress("elementaire", [
  "elementaire:0", "elementaire:2", "elementaire:9", "elementaire:99"
]), { total: 10, completed: 3, percent: 30 });
assert.deepEqual(academy.getLevelUnitProgress("intermediaire", [
  "elementaire:0", "intermediaire:0", "intermediaire:1"
]), { total: 10, completed: 2, percent: 20 });
assert.deepEqual(academy.getLevelUnitProgress("debutant", ["debutant:0"]),
  { total: 0, completed: 0, percent: 0 },
  "Le suivi des nouveaux modules ne doit pas remplacer le parcours débutant existant.");
