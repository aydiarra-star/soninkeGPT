/* ============================================
   SONINKEGPT — L'assistant vocal de la langue soninké
   - Réponses exclusivement issues du corpus soninké attesté
   - Contrôle linguistique : jamais de bambara, malinké, peul, wolof,
     arabe, dioula ni d'expression étrangère présentée comme soninké
   - Voix de référence du corpus sur tous les contenus audio
   - Aucun moteur vocal du navigateur
   - Niveaux d'apprentissage : débutant, intermédiaire, avancé
   - Favoris : mots, phrases et expressions à réécouter
   ============================================ */

// ── Constants ──
const DATA_URL = "data/source/lexique-soninke-fr-base.csv";
const REFERENCE_CORPUS_URL = "data/source/lot-proverbes-salutations-lexique-k-2026-12-22.json";
const HOMONYMS_URL = "data/source/lexique-homonymes-valides-2026-10-25.csv";
const PRONOUNS_URL = "data/source/pronoms-personnels-valides-2026-10-25.csv";
const VALIDATED_LIST_URL = "data/source/liste-lexicale-validee-2026-10-25.csv";
const NUMERATION_URL = "data/source/numeration-cardinale-candidates.csv";
const MANIFEST_URL = "data/source/manifest-577-review.csv";
const AUDIO_AUDIT_URL = "reports/audio-transfer-audit.csv";
const CANDIDATES_URL = "data/candidates/external-lexicon-candidates.csv";
const DOCUMENT_CANDIDATES_URL = "data/candidates/document-2026-12-18.csv";
const DOCUMENT_COLLISIONS_URL = "data/reports/triage-collisions-mots-document-2026-12-18.csv";
const REGIONAL_VARIANTS_URL = "data/source/variantes-regionales-validees-2026-12-19.csv";
const L57_L70_URL = "data/candidates/lot-l57-l70-2026-12-19.csv";
const LOT18_CANDIDATES_URL = "data/candidates/lot-referent-2026-12-18.csv";
const ETHNO_ATTESTATIONS_URL = "data/candidates/attestations-referent-ethnobotanique-faune-peche-2026-12-27.csv";
const RESEARCH_LEXICAL_URL = "data/candidates/recherche-lexicale-vegetation-faune-hydrologie-peche-2026-12-27.csv";
const HEAD_FACE_URL = "data/source/head-face-audio-recording-queue.csv";
const SAMPLES_URL = "data/source/soninke-samples.jsonl";
const FICHE_VAL_1_URL = "data/source/reports/fiche-validation-referent-soninke.csv";
const FICHE_VAL_4_URL = "data/source/reports/fiche-validation-referent-soninke-04.csv";
const REVUE_DICT_URL = "data/source/reports/revue-enrichissement-dictionnaire-soninke.csv";
const RENVOIS_URL = "data/source/reports/controle-renvois-dictionnaire-soninke-2026-10-21.csv";

const GUARD_URL = "data/validation/non-soninke-forms.json";
const VOICE_MEMORY_URL = "data/voice-memory.json?v=20261227-audio-recency-1";

const STORAGE_KEY = "soninkegpt_conversations";
const THEME_KEY = "soninkegpt_theme";
const VOICE_PREF_KEY = "soninkegpt_voice_replies";
const LEVEL_KEY = "soninkegpt_level";
const FAVORITES_KEY = "soninkegpt_favorites";
const MAX_DISPLAY = 100;

// Préférence additive : seule la langue des réponses change, jamais le corpus.
(function initResponseLanguage() {
  const key = "soninkegpt_response_language";
  const select = typeof document !== "undefined" && document && typeof document.getElementById === "function" ? document.getElementById("response-language") : null;
  let language = "fr";
  try { const saved = localStorage.getItem(key); if (saved === "en" || saved === "fr") language = saved; } catch {}
  const apply = (value) => {
    language = value === "en" ? "en" : "fr";
    window.SONINKEGPT_RESPONSE_LANGUAGE = language;
    if (select) select.value = language;
    try { localStorage.setItem(key, language); } catch {}
  };
  apply(language);
  if (select) select.addEventListener("change", () => apply(select.value));
})();


// ── State ──
const state = {
  entries: [],
  samples: [],
  grammarRules: [],
  referenceCorpus: null,
  referenceCorpusRecords: [],
  documentCollisionRecords: [],
  ethnoAttestationRecords: [],
  researchLexicalRecords: [],
  attestationIndexes: null,
  audioList: [],
  audioByWord: new Map(),
  audioByOrtho: new Map(),
  relatedAudioByStem: new Map(),
  conversations: [],
  activeConversationId: null,
  direction: "all",
  isGenerating: false,
  activeStream: null,
  voiceReplies: true,
  listening: false,
  recognition: null,
  recorder: null,
  mediaStream: null,
  recordChunks: [],
  lastTranscript: "",
  recordTimerId: null,
  recordStartedAt: 0,
  speechToken: 0,
  currentAudio: null,
  sharedAudio: null,
  audioCtx: null,
  audioBufferCache: new Map(),
  audioByVariant: new Map(),
  referenceVoice: { model: "", references: [], count: 0 },
  guard: new Set(),
  guardInfo: [],
  favorites: [],
  favoriteFilter: "all",
  level: "debutant",
  dataReady: null,
  coreDataReady: null,
  audioDataReady: null,
  audioMetadataLoaded: false,
  lastLinguisticTrace: null,
  indexVersion: null,
  shiftHeld: false,
};

// ── Niveaux d'apprentissage ──
const LEVELS = {
  debutant: {
    label: "Débutant",
    maxEntries: 3,
    maxSamples: 1,
    showTranslations: true,
    hint: "Traductions complètes, phrases courtes et écoute guidée.",
    guidance: "Écoutez chaque forme, puis répétez-la à voix haute.",
  },
  intermediaire: {
    label: "Intermédiaire",
    maxEntries: 6,
    maxSamples: 2,
    showTranslations: true,
    hint: "Traductions, variantes et exemples du corpus.",
    guidance: "Comparez les variantes et repérez les formes du quotidien.",
  },
  avance: {
    label: "Avancé",
    maxEntries: 10,
    maxSamples: 3,
    showTranslations: true,
    hint: "Formes attestées, variantes, notes et exemples.",
    guidance: "Travaillez les variantes et les formes fléchies du corpus.",
  },
};

// ── Contrat linguistique unique (Phase 2) ──
// Toute réponse construite reçoit un statut explicite et une trace interne
// (ids d'entrées/règles utilisés, version d'index). Un brouillon lexical
// assemblé dans l'ordre français n'est jamais présenté comme une phrase.
const LINGUISTIC_STATUSES = {
  VALIDATED: "VALIDÉ",
  PROPOSED: "PROPOSITION",
  UNAVAILABLE: "INDISPONIBLE",
};
const UNAVAILABLE_SENTENCE_MESSAGE = "Je ne dispose pas encore des éléments linguistiques validés nécessaires pour construire cette phrase.";
const GRAMMAR_GENERATION_RULES = {
  imperfective: "ongoing-variants",
  future: "future-near",
  futureFar: "future-distant",
  imperfectiveNeg: "verb-negation",
  pastNeg: "verb-negation",
  futureNearNeg: "verb-negation",
};

function grammarRuleById(ruleId) {
  return (state.grammarRules || []).find((rule) => rule && rule.id === ruleId) || null;
}

function grammarRuleAllowsGeneration(ruleId) {
  const rule = grammarRuleById(ruleId);
  return !!rule && (rule.status === "validated" || rule.status === "partially_validated");
}

function currentIndexVersion() {
  if (state.indexVersion) return state.indexVersion;
  return `corpus-${state.entries.length}-samples-${state.samples.length}-rules-${state.grammarRules.length}`;
}

function setLinguisticTrace(trace = {}) {
  const allowed = Object.values(LINGUISTIC_STATUSES);
  const dedup = (values) => [...new Set((values || []).filter(Boolean).map(String))];
  const normalized = {
    status: allowed.includes(trace.status) ? trace.status : LINGUISTIC_STATUSES.UNAVAILABLE,
    sentence: trace.sentence || null,
    entryIds: dedup(trace.entryIds),
    ruleIds: dedup(trace.ruleIds),
    sourceIds: dedup(trace.sourceIds),
    missing: dedup(trace.missing),
    notes: dedup(trace.notes),
    indexVersion: trace.indexVersion || currentIndexVersion(),
  };
  state.lastLinguisticTrace = normalized;
  return normalized;
}

function linguisticStatusLine(status) {
  if (status === LINGUISTIC_STATUSES.VALIDATED) {
    return "*Statut : VALIDÉ — forme attestée dans le corpus.*\n\n";
  }
  if (status === LINGUISTIC_STATUSES.PROPOSED) {
    return "*Statut : PROPOSITION — phrase composée uniquement à partir de règles grammaticales documentées et d'entrées attestées ; composition à confirmer.*\n\n";
  }
  return "*Statut : INDISPONIBLE.*\n\n";
}

function phrasebookTraceId(phrase) {
  return phrase ? `phrasebook:${normalizeLexicalKey(phrase.snk || "")}` : null;
}

function currentLevel() {
  return LEVELS[state.level] || LEVELS.debutant;
}

// Parcours pédagogique progressif : une seule petite leçon à la fois.
// La progression est conservée localement et n'avance que sur demande explicite.
const COURSE_PROGRESS_KEY = "soninkegpt_course_lesson_index";
const COURSE_LESSONS = [
  {
    title: "Saluer et demander des nouvelles",
    objective: "Savoir saluer une personne ou un groupe, puis demander comment cela va.",
    items: [
      ["Xa wouy Diom", "Salutation respectueuse."],
      ["an wouydiom", "Salutation adressée à une personne."],
      ["an moxo", "Comment ça va ? (à une personne)."],
      ["qa moxo", "Comment allez-vous ? (pluriel)."]
    ],
    exercise: "Choisissez une salutation adaptée, puis dites an moxo à une personne."
  },
  {
    title: "Répondre et remercier",
    objective: "Répondre simplement et remercier sans ajouter de formule non vérifiée.",
    items: [
      ["Toora nta", "Tout va bien."],
      ["toora su nta", "Tu vas bien."],
      ["Nawari", "Merci."]
    ],
    exercise: "Dites Toora nta, puis utilisez Nawari après avoir reçu de l'aide."
  },
  {
    title: "Demander et donner son nom",
    objective: "Utiliser les deux formules de présentation fournies par le référent.",
    items: [
      ["An toxo", "Tu t'appelles comment ?"],
      ["N toxo ...", "Je m'appelle … (formule à compléter)."]
    ],
    exercise: "Posez la question An toxo, puis répondez avec N toxo suivi de votre prénom."
  }
];

function getCourseLessonIndex() {
  try {
    const value = Number(localStorage.getItem(COURSE_PROGRESS_KEY));
    return Number.isInteger(value) && value >= 0 ? Math.min(value, COURSE_LESSONS.length) : 0;
  } catch { return 0; }
}

function setCourseLessonIndex(index) {
  try { localStorage.setItem(COURSE_PROGRESS_KEY, String(index)); } catch {}
}

function renderCourseLesson(index) {
  if (index >= COURSE_LESSONS.length) {
    return "**Parcours de base terminé**\nVous avez parcouru les trois premières étapes. Le cours ne recommence pas automatiquement : demandez une révision ciblée ou un nouveau module.\n\n";
  }
  const lesson = COURSE_LESSONS[index];
  let out = "**Cours de soninké · Étape " + (index + 1) + "/" + COURSE_LESSONS.length + "**\n";
  out += "**" + lesson.title + "**\n";
  out += "Objectif : " + lesson.objective + "\n\n";
  for (const [form, meaning] of lesson.items) out += soninkeBlock(form, meaning, "expression");
  out += "**Petit exercice**\n" + lesson.exercise + "\n\n";
  out += "Prenez le temps de maîtriser cette étape. Pour avancer, demandez explicitement « leçon suivante ».\n\n";
  return out;
}

function handleCourseRequest(lower) {
  const start = /^(on commence|commençons|commencons|commence|cours|leçon|lecon|apprendre le soninké|apprendre le soninke)(?:\s|$)/i.test(lower);
  const next = /^(leçon suivante|lecon suivante|étape suivante|etape suivante|suite|continuer le cours|prochaine leçon|prochaine lecon)(?:\s|$)/i.test(lower);
  if (!start && !next) return null;
  let index = getCourseLessonIndex();
  if (start && index >= COURSE_LESSONS.length) index = 0;
  if (next) index = Math.min(index + 1, COURSE_LESSONS.length);
  setCourseLessonIndex(index);
  return renderCourseLesson(index);
}

// Nombre d'enregistrements disponibles avec la voix de référence.
state.audioReferenceCount = function () {
  return state.audioByWord.size;
};

// ── Expressions attestées du corpus soninké ──
const PHRASEBOOK = [
  { fr: "tôt le matin les femmes du village vont au fleuve", snk: "Suxuba fane debén yaxaru daga hanŋe", alt: [], note: "Formulation et traduction explicitement confirmées par le référent le 2026-12-26." },
  { fr: "le vieux est malade", snk: "Yougo xasse", alt: ["Yougo xirisse tewoyi ya"], note: "Deux formulations explicitement confirmées par le référent pour le même sens le 2026-12-26 ; conserver les graphies fournies." },
  { fr: "les enfants sont à l’école", snk: "Lemunu Mpai ecolu", alt: [], note: "Formulation explicitement confirmée par le référent le 2026-12-26. La précision « xaranka » est conservée dans la validation documentaire, sans être transformée en variante de phrase." },
  { fr: "nous sommes à Dakar", snk: "o fay Dakar", alt: [], note: "Formulation explicitement confirmée par le référent le 2026-12-26." },
  { fr: "j’étais malade", snk: "n tewoyi ten ŋa ŋi", alt: [], note: "Formulation explicitement confirmée par le référent le 2026-12-26." },
  { fr: "ils étaient prêts", snk: "O Moxo gomu", alt: ["o duguta"], note: "Deux formulations explicitement confirmées par le référent pour le même sens le 2026-12-26 ; conserver les graphies fournies." },
  { fr: "bonjour maman", snk: "an wouydiom ma", alt: [], note: "forme fournie par le référent linguistique : salutation adressée à maman" },
  { fr: "bonjour", snk: "Xa wouy Diom", alt: ["an wouydiom", "an moxo", "qa moxo"], note: "Xa wouy Diom = salutation respectueuse (pluriel) · an wouydiom = à une personne · an moxo / qa moxo = comment ça va" },
  { fr: "salut", snk: "Xa wouy Diom", alt: ["an wouydiom", "an moxo"], note: "salutation courante" },
  { fr: "bonsoir", snk: "lellaane", alt: ["Xa wouy Diom"], note: "salutation de l'après-midi / soir" },
  { fr: "bienvenue", snk: "bisimilla", alt: ["Xa wouy Diom"], note: "bonne arrivée, accueillir" },
  { fr: "merci", snk: "nawari", alt: [], note: "forme de remerciement confirmée ; nawaari reste une entrée distincte à vérifier, sans équivalence enseignée" },
  { fr: "au revoir", snk: "oyi waxati", alt: ["hali telle"], note: "salutation de départ" },
  { fr: "comment allez-vous", snk: "qa moxo", alt: ["Xa wouy Diom"], note: "pluriel / politesse · forme de source externe à confirmer" },
  { fr: "ça va", snk: "toora nta", alt: ["toora su nta"], note: "tout va bien (aucun mal) · traduction complémentaire du référent : toora su nta = tu vas bien" },
  { fr: "tu vas bien", snk: "toora su nta", alt: ["toora nta"], note: "traduction fournie par le référent linguistique ; audio à rechercher/produire et valider" },
  { fr: "je veux apprendre la langue soninké", snk: "N ga moula na Soninkanxannen xara", alt: [], note: "phrase fournie par le référent linguistique. Décomposition : N = je ; ga moula na = je veux / j’ai envie de ; Soninkanxannen = la langue soninké ; xara = apprendre / étudier. Audio à rechercher/produire puis valider." },
  { fr: "je m’appelle …", snk: "N toxo ...", alt: [], note: "formule à compléter avec le nom ; fournie par le référent linguistique. Audio à rechercher/produire puis valider." },
  { fr: "tu t’appelles comment ?", snk: "An toxo", alt: [], note: "question fournie par le référent linguistique. Audio à rechercher/produire puis valider." },
  { fr: "oui", snk: "ee", alt: [], note: "approbation" },
  { fr: "non", snk: "ayi", alt: [], note: "négation" },
  { fr: "pardon", snk: "mbaari", alt: ["yampa"], note: "excusez-moi · yampa = pardonner" },
  { fr: "excusez-moi", snk: "mbaari", alt: ["yampa"], note: "demander pardon" },
  { fr: "je", snk: "nké", alt: ["n"], note: "pronom 1re personne singulier" },
  { fr: "moi", snk: "nké", alt: [], note: "pronom" },
  { fr: "tu", snk: "an", alt: ["anké", "i"], note: "pronom 2e personne singulier" },
  { fr: "toi", snk: "anké", alt: ["an"], note: "pronom" },
  { fr: "il", snk: "a", alt: ["aké"], note: "pronom 3e personne singulier" },
  { fr: "elle", snk: "a", alt: ["aké"], note: "pronom 3e personne singulier" },
  { fr: "nous", snk: "o", alt: ["oku"], note: "pronom 1re personne pluriel" },
  { fr: "vous", snk: "xa", alt: [], note: "pronom 2e personne pluriel" },
  { fr: "partir", snk: "daga", alt: [], note: "verbe" },
  { fr: "aller", snk: "daga", alt: [], note: "verbe" },
  { fr: "venir", snk: "ri", alt: [], note: "verbe" },
  { fr: "parler", snk: "sefe", alt: [], note: "verbe" },
  { fr: "manger", snk: "yige", alt: ["yiga"], note: "verbe" },
  { fr: "boire", snk: "mini", alt: [], note: "verbe" },
  { fr: "dormir", snk: "qenqe", alt: [], note: "verbe" },
  { fr: "travailler", snk: "goli", alt: [], note: "verbe" },
  { fr: "regarder", snk: "faye", alt: [], note: "verbe" },
  { fr: "voir", snk: "wori", alt: [], note: "verbe" },
  { fr: "écrire", snk: "safa", alt: [], note: "verbe" },
  { fr: "prendre", snk: "wutu", alt: [], note: "verbe" },
  { fr: "donner", snk: "kini", alt: [], note: "verbe" },
  { fr: "aimer", snk: "xanu", alt: ["munda"], note: "verbe" },
  { fr: "asseoir", snk: "taxu", alt: [], note: "verbe" },
  { fr: "eau", snk: "ji", alt: [], note: "nom" },
  { fr: "riz", snk: "maro", alt: ["mano"], note: "nom" },
  { fr: "lait", snk: "xati", alt: [], note: "nom" },
  { fr: "maison", snk: "ka", alt: [], note: "nom" },
  { fr: "marché", snk: "saxa", alt: ["sakha"], note: "nom" },
  { fr: "enfant", snk: "lemine", alt: ["komo"], note: "nom" },
  { fr: "femme", snk: "yaxare", alt: ["yaxaré"], note: "nom" },
  { fr: "homme", snk: "yugo", alt: [], note: "nom" },
  { fr: "père", snk: "haabe", alt: ["baaba", "faba"], note: "nom" },
  { fr: "papa", snk: "baaba", alt: ["haabe", "faba"], note: "nom" },
  { fr: "mère", snk: "saaxe", alt: [], note: "nom" },
  { fr: "maman", snk: "saaxe", alt: [], note: "nom" },
  { fr: "aujourd'hui", snk: "lenki", alt: [], note: "adverbe" },
  { fr: "hier", snk: "daru", alt: [], note: "adverbe" },
  { fr: "jour", snk: "koota", alt: ["koota su"], note: "nom · koota su = chaque jour" },
  { fr: "matin", snk: "suxuba", alt: [], note: "nom" },
  { fr: "toujours", snk: "waxati su", alt: [], note: "expression = à tout moment" },
  { fr: "jamais", snk: "abada", alt: [], note: "adverbe" },
  { fr: "grand", snk: "qoore", alt: [], note: "adjectif" },
  { fr: "petit", snk: "loxe", alt: [], note: "adjectif" },
  { fr: "bon", snk: "sire", alt: [], note: "adjectif confirmé par le référent linguistique" },
  { fr: "beaucoup", snk: "gaba", alt: ["gabe"], note: "quantitatif" },
  { fr: "peu", snk: "honne", alt: [], note: "quantitatif" },
  { fr: "dieu", snk: "Alla", alt: [], note: "nom religieux confirmé par le référent linguistique" },
];

// ════════════════════════════════════════════════════════════
//  CONTRÔLE LINGUISTIQUE — fiabilité avant quantité
//  Toute forme présentée comme soninké doit être attestée dans
//  le corpus (référent, lexique, phrases parallèles).
// ════════════════════════════════════════════════════════════

const ATTESTATION = {
  referent: { rank: 4, label: "Forme confirmée", cls: "is-attested" },
  corpus: { rank: 3, label: "Forme disponible", cls: "is-attested" },
  composed: { rank: 1, label: "Hypothèse de composition · non validée", cls: "is-review" },
  review: { rank: 2, label: "À vérifier", cls: "is-review" },
  reference: { rank: 3, label: "Voix de référence", cls: "is-attested" },
  unknown: { rank: 0, label: "Sens non établi", cls: "is-unknown" },
  excluded: { rank: -1, label: "Forme écartée · non soninké", cls: "is-unknown" },
};

function loadGuard() {
  try {
    const raw = localStorage.getItem("soninkegpt_guard_cache");
    if (raw) applyGuard(JSON.parse(raw));
  } catch {}
}

function applyGuard(payload) {
  const list = Array.isArray(payload?.excluded) ? payload.excluded : [];
  state.guardInfo = list;
  state.guard = new Set();
  for (const item of list) {
    const form = typeof item === "string" ? item : item && item.form;
    const key = normalizeWord(form);
    if (key) state.guard.add(key);
  }
}

function isExcludedForm(form) {
  const key = normalizeWord(form);
  if (!key) return false;
  if (state.guard.has(key)) return true;
  const tokens = key.split(/\s+/).filter(Boolean);
  return tokens.length > 1 && tokens.every((t) => state.guard.has(t));
}

function hasExplicitToneMark(value) {
  const toneMarks = new Set([0x0300, 0x0301, 0x0302, 0x0304, 0x030c]);
  return Array.from(String(value || "").normalize("NFD"))
    .some((character) => toneMarks.has(character.codePointAt(0)));
}

function normalizeLegacyNyaSearchKey(value) {
  // Alias de recherche historique uniquement ; l'index lexical et l'audio gardent les graphies distinctes.
  return normalizeWord(String(value || "").replace(/[ñÑ]/g, "ɲ"));
}

function matchesSoninkeForm(candidate, query) {
  if (hasExplicitToneMark(query)) {
    return normalizeLexicalKey(candidate) === normalizeLexicalKey(query);
  }
  return normalizeWord(candidate) === normalizeWord(query) ||
    normalizeLegacyNyaSearchKey(candidate) === normalizeLegacyNyaSearchKey(query);
}

// Formes de recherche françaises (rappel uniquement ; les formes affichées
// et les statuts du corpus ne sont jamais réécrits). Source unique utilisée
// par l'index inversé et par buildLocalCorpusContext.
const FRENCH_IRREGULAR_LEMMAS = {
  mordu: ["mordre"], mordue: ["mordre"], mordus: ["mordre"], mordues: ["mordre"],
};

function frenchSearchTokenForms(value) {
  return frenchTokenFormsFromNormalized(normalizeWord(value || ""));
}

const FRENCH_TOKEN_FORMS_CACHE = new Map();

function frenchTokenFormsFromNormalized(rawToken) {
  const cachedForms = FRENCH_TOKEN_FORMS_CACHE.get(rawToken);
  if (cachedForms) return cachedForms;
  const token = rawToken.replace(/^(?:[ldjnmtsquc])'/i, "");
  const forms = [];
  const addForm = (form) => { if (form && !forms.includes(form)) forms.push(form); };
  addForm(rawToken);
  addForm(token);
  for (const lemma of FRENCH_IRREGULAR_LEMMAS[token] || []) {
    addForm(lemma);
    addForm(lemma.replace(/re$/, ""));
  }
  if (token.length >= 5) {
    if (token.endsWith("s")) addForm(token.slice(0, -1));
    for (const suffix of ["aient", "ement", "ations", "ation", "ées", "ée", "és", "ent", "ons", "ez", "ais", "ait", "er", "ir", "re", "es", "e"]) {
      if (token.endsWith(suffix) && token.length - suffix.length >= 3) {
        addForm(token.slice(0, -suffix.length));
      }
    }
  }
  FRENCH_TOKEN_FORMS_CACHE.set(rawToken, forms);
  return forms;
}

function normalizeSoninkeSearchKey(value) {
  return soninkeSearchKeyFromLexicalKey(normalizeLexicalKey(value || ""));
}

function soninkeSearchKeyFromLexicalKey(key) {
  return String(key || "")
    .replace(/kh/g, "x")
    .replace(/ɲ/g, "ny")
    .replace(/ŋ/g, "ng")
    .replace(/gn/g, "ny")
    .replace(/tch/g, "c")
    .replace(/dj/g, "j")
    .replace(/ou/g, "u")
    .replace(/gu(?=[ei])/g, "g")
    .replace(/'/g, "");
}

function frenchEntryValuesOf(entry) {
  return [
    entry?.francais,
    entry?.definition,
    entry?.synonymes_fr,
  ].flatMap((value) => Array.isArray(value) ? value : String(value || "").split(/[;,|\n]+/))
    .map((value) => String(value || "").trim()).filter(Boolean);
}

function frenchWordSetOf(value, target = new Set()) {
  for (const token of normalizeWord(value || "").split(/[^\p{L}\p{M}\d]+/u).filter(Boolean)) {
    for (const form of frenchTokenFormsFromNormalized(token)) target.add(form);
  }
  return target;
}

function createAttestationAccumulator() {
  return {
    entrySearch: new Map(),
    entriesByFrenchToken: new Map(),
    entriesBySoninkeToken: new Map(),
    entriesBySoninkeOrthoToken: new Map(),
    knownSoninkeTokens: new Set(),
  };
}

function addEntryToTokenIndex(index, token, entry) {
  if (!token) return;
  if (!index.has(token)) index.set(token, []);
  index.get(token).push(entry);
}

function indexEntryIntoAccumulator(acc, entry) {
    const snk = normalizeWord(entry.soninke);
    const frFull = normalizeWord(entry.francais);
    const frBare = frFull.replace(/^(?:le\s|la\s|les\s|un\s|une\s|l'|d'|du\s|des\s|de la\s|de\s)/, "");
    const senses = frFull.split(/[;/,]/).map((sense) => sense.trim()).filter(Boolean);
    const synonyms = String(entry.synonymes_fr || "").split(/[;,|\n]/).map(normalizeWord).filter(Boolean);
    const variants = String(entry.variantes || "").split(/[;,|]/).map(normalizeWord).filter(Boolean);
    const lexicalVariants = String(entry.variantes || "").split(/[;,|]/).map(normalizeLexicalKey).filter(Boolean);
    const allTokens = [
      ...snk.split(/\s+/),
      ...frFull.split(/[\s,;()/']+/),
      ...frBare.split(/[\s,;()/']+/),
      ...synonyms.flatMap((v) => v.split(/\s+/)),
      ...variants.flatMap((v) => v.split(/\s+/)),
    ].filter(Boolean);
    const frenchValues = frenchEntryValuesOf(entry);
    const frenchWordSet = new Set();
    for (const value of frenchValues) frenchWordSetOf(value, frenchWordSet);
    const snkLexicalKey = normalizeLexicalKey(entry.soninke);
    const snkOrtho = normalizeSoninkeOrtho(entry.soninke);
    acc.entrySearch.set(entry, {
      snk,
      snkLexicalKey,
      snkOrtho,
      frFull,
      frBare,
      senses,
      synonyms,
      variants,
      lexicalVariants,
      allTokens,
      exempleNorm: normalizeWord(entry.exemple_original || ""),
      frenchValues,
      frenchWordSet,
    });
    for (const token of frenchWordSet) addEntryToTokenIndex(acc.entriesByFrenchToken, token, entry);
    const soninkeTokenSet = new Set();
    const soninkeOrthoTokenSet = new Set();
    for (const token of soninkeSearchKeyFromLexicalKey(snkLexicalKey).split(/[^\p{L}\p{M}\d'-]+/u).filter(Boolean)) soninkeTokenSet.add(token);
    for (const token of snkOrtho.split(/[^\p{L}\p{M}\d]+/u).filter(Boolean)) soninkeOrthoTokenSet.add(token);
    for (const part of String(entry.variantes || "").split(/[;,|\n]+/)) {
      for (const token of normalizeSoninkeSearchKey(part).split(/[^\p{L}\p{M}\d'-]+/u).filter(Boolean)) soninkeTokenSet.add(token);
      for (const token of normalizeSoninkeOrtho(part).split(/[^\p{L}\p{M}\d]+/u).filter(Boolean)) soninkeOrthoTokenSet.add(token);
    }
    for (const token of soninkeTokenSet) addEntryToTokenIndex(acc.entriesBySoninkeToken, token, entry);
    for (const token of soninkeTokenSet) acc.knownSoninkeTokens.add(token);
    for (const token of soninkeOrthoTokenSet) addEntryToTokenIndex(acc.entriesBySoninkeOrthoToken, token, entry);
}

function finalizeAttestationIndexes(acc) {
  const createIndex = (items, field, normalize) => {
    const index = new Map();
    for (const item of items || []) {
      const key = normalize(item?.[field]);
      if (!key) continue;
      if (!index.has(key)) index.set(key, []);
      index.get(key).push(item);
    }
    return index;
  };
  for (const value of [
    ...(state.samples || []).map((sample) => sample.soninke),
    ...PHRASEBOOK.flatMap((phrase) => [phrase.snk, ...(phrase.alt || [])]),
    ...(state.referenceCorpusRecords || []).flatMap((record) => [record.soninke, record.continuation || ""]),
    ...(state.audioList || []).map((audio) => audio.text),
  ].filter(Boolean)) {
    for (const part of String(value).split(/[;,|\n]+/)) {
      for (const token of normalizeSoninkeSearchKey(part).split(/[^\p{L}\p{M}\d'-]+/u).filter(Boolean)) acc.knownSoninkeTokens.add(token);
    }
  }
  const entriesByWord = new Map();
  const entriesByLexical = new Map();
  const addFormEntry = (index, key, entry) => {
    if (!key) return;
    if (!index.has(key)) index.set(key, []);
    const matches = index.get(key);
    if (!matches.includes(entry)) matches.push(entry);
  };
  for (const entry of state.entries || []) {
    const cached = acc.entrySearch.get(entry);
    if (!cached) continue;
    for (const key of [cached.snk, ...cached.variants]) addFormEntry(entriesByWord, key, entry);
    for (const key of [cached.snkLexicalKey, ...cached.lexicalVariants]) addFormEntry(entriesByLexical, key, entry);
  }
  state.attestationIndexes = {
    entriesByWord,
    entriesByLexical,
    samplesByWord: createIndex(state.samples, "soninke", normalizeWord),
    samplesByLexical: createIndex(state.samples, "soninke", normalizeLexicalKey),
    entrySearch: acc.entrySearch,
    entriesByFrenchToken: acc.entriesByFrenchToken,
    entriesBySoninkeToken: acc.entriesBySoninkeToken,
    entriesBySoninkeOrthoToken: acc.entriesBySoninkeOrthoToken,
    frenchVocab: [...acc.entriesByFrenchToken.keys()],
    soninkeVocab: [...acc.entriesBySoninkeToken.keys()],
    gerundifEntries: (state.entries || []).filter((entry) => /verbe_gerondif/i.test(entry.categorie || "")),
    knownSoninkeTokens: acc.knownSoninkeTokens,
    entriesLength: state.entries.length,
    samplesLength: state.samples.length,
    audioLength: (state.audioList || []).length,
    referenceLength: (state.referenceCorpusRecords || []).length,
  };
  state.indexVersion = `corpus-${state.entries.length}-samples-${state.samples.length}-rules-${state.grammarRules.length}-audio-${(state.audioList || []).length}-grammar-v2`;
}

function buildAttestationIndexes() {
  state._indexBuildGeneration = (state._indexBuildGeneration || 0) + 1;
  const acc = createAttestationAccumulator();
  for (const entry of state.entries || []) indexEntryIntoAccumulator(acc, entry);
  finalizeAttestationIndexes(acc);
}

// Construction par morceaux pour le démarrage : le fil principal rend la
// main entre les lots d'entrées afin de ne jamais bloquer l'interface.
// Un appel synchrone concurrent (buildAttestationIndexes) invalide le lot
// en cours via le compteur de génération.
async function buildAttestationIndexesChunked() {
  const generation = (state._indexBuildGeneration = (state._indexBuildGeneration || 0) + 1);
  const acc = createAttestationAccumulator();
  const entries = state.entries || [];
  for (let offset = 0; offset < entries.length; offset += 900) {
    for (const entry of entries.slice(offset, offset + 900)) indexEntryIntoAccumulator(acc, entry);
    if (state._indexBuildGeneration !== generation) return;
    await yieldToUi();
  }
  if (state._indexBuildGeneration !== generation) return;
  finalizeAttestationIndexes(acc);
}

function indexedSoninkeMatches(kind, form) {
  const indexes = state.attestationIndexes;
  if (!indexes || indexes.entriesLength !== state.entries.length ||
      indexes.samplesLength !== state.samples.length) {
    buildAttestationIndexes();
  }
  const currentIndexes = state.attestationIndexes;
  if (!indexes) {
    const collection = kind === "entries" ? state.entries : state.samples;
    return collection.filter(item => matchesSoninkeForm(item.soninke, form));
  }
  const explicitTone = hasExplicitToneMark(form);
  const index = kind === "entries"
    ? (explicitTone ? currentIndexes.entriesByLexical : currentIndexes.entriesByWord)
    : (explicitTone ? currentIndexes.samplesByLexical : currentIndexes.samplesByWord);
  const key = explicitTone ? normalizeLexicalKey(form) : normalizeWord(form);
  return index.get(key) || [];
}

function phrasebookMatchesForm(phrase, query) {
  const forms = [phrase.snk, ...(phrase.alt || [])];
  if (forms.some((form) => matchesSoninkeForm(form, query))) return true;
  // Sans ton explicite, élargir à l'équivalence orthographique documentée.
  // Avec ton explicite, ne jamais rapprocher deux formes tonalement distinctes.
  if (hasExplicitToneMark(query)) return false;
  const ortho = normalizeSoninkeOrtho(query);
  return ortho.length >= 3 && forms.some((form) => normalizeSoninkeOrtho(form) === ortho);
}

// Une entrée présente dans le livret peut rester consultable sans être validée.
// Les marqueurs explicites de vérification ne doivent jamais devenir « attesté ».
function isPhrasebookPending(phrase) {
  return /source externe à confirmer|à confirmer par le référent|candidat[^.]*à vérifier/i
    .test(String(phrase?.note || ""));
}

function isSamplePending(sample) {
  return /source not independently revalidated|non revalidée indépendamment|à vérifier|a_verifier|candidate|unverified|non validé/i
    .test(String(sample?.project_status || sample?.status || ""));
}

function isEntryPending(entry) {
  return !!entry?.isCandidate ||
    /a_verifier|a_clarifier|externe|candidate|à vérifier|unverified|non validé/i
      .test(String(entry?.statut || entry?.status || ""));
}

function formatSampleBlock(sample) {
  const pending = isSamplePending(sample);
  const label = pending
    ? String(sample?.french || "Sens à confirmer") + " · sens à confirmer"
    : String(sample?.french || "Sens non renseigné pour le moment.");
  let out = soninkeBlock(sample?.soninke, label, "phrase");
  if (pending) {
    out += "*Sens à confirmer.*\n";
  }
  return out;
}

function isAttestedSoninkeSpan(span) {
  const key = normalizeWord(span);
  if (!key || isExcludedForm(span)) return false;
  if (indexedSoninkeMatches("entries", span).some((e) => !isEntryPending(e))) return true;
  const phraseMatches = PHRASEBOOK.filter((p) => phrasebookMatchesForm(p, span));
  if (phraseMatches.some((phrase) => !isPhrasebookPending(phrase))) return true;
  // Une relation candidate du livret ne doit pas empêcher la vérification
  // des exemples indépendants et confirmés du corpus.
  if (indexedSoninkeMatches("samples", span).some((s) => !isSamplePending(s))) return true;
  if (findAudioInfo(span)) return true;
  // Forme inaccomplie régulière (-na/-ne/-ni/-no/-nu) d'un verbe attesté du corpus
  const impfMatch = key.match(/^(.+?[aeiou])n([aeiou])$/);
  if (impfMatch && impfMatch[1].slice(-1) === impfMatch[2]) {
    const stem = impfMatch[1];
    if (state.entries.some((e) => /verbe/i.test(e.categorie || "") && normalizeWord(e.soninke) === stem)) {
      return true;
    }
  }
  return false;
}

// Attestation d'une forme soninké, sans jamais inventer de source.
// Le statut linguistique prime sur la simple présence d'un audio.
function attestationOf(form) {
  const key = normalizeWord(form);
  if (!key) return { level: "unknown", ...ATTESTATION.unknown };

  if (isExcludedForm(form)) return { level: "excluded", ...ATTESTATION.excluded };

  // Une validation explicite du référent pour une phrase exacte prime sur
  // une entrée lexicale homonyme ou une attestation générique du corpus.
  // Cette priorité reste limitée aux relations datées et explicitement confirmées.
  const phraseMatches = PHRASEBOOK.filter((p) => phrasebookMatchesForm(p, form));
  const confirmedPhrase = phraseMatches.find((candidate) => !isPhrasebookPending(candidate));
  if (confirmedPhrase && /confirm(?:ée|ées) par le référent(?: pour le même sens)? le 2026-12-26/i.test(String(confirmedPhrase.note || ""))) {
    return { level: "referent", ...ATTESTATION.referent, phrase: confirmedPhrase, audio: findAudioInfo(form) };
  }

  // 1. Entrée lexicale (validée par le référent, corpus, ou source externe)
  const entryMatches = indexedSoninkeMatches("entries", form);
  if (entryMatches.length) {
    // Une entrée candidate ne doit pas masquer une attestation confirmée distincte.
    const entry = entryMatches.find((candidate) => !isEntryPending(candidate)) || entryMatches[0];
    const statut = String(entry.statut || "");
    const level = /valide_par_referent|fourni_par_referent/i.test(statut)
      ? "referent"
      : isEntryPending(entry)
        ? "review"
        : "corpus";
    return { level, ...ATTESTATION[level], entry, entryMatches: [...entryMatches], audio: findAudioInfo(form) };
  }

  // 2. Livret d'expressions
  if (confirmedPhrase) {
    // La validation humaine est strictement limitée à la phrase explicitement confirmée.
    // Les autres notes « fournie par le référent » ne valent pas validation globale.
    const phraseLevel = /confirm(?:ée|ées) par le référent(?: pour le même sens)? le 2026-12-26/i.test(String(confirmedPhrase.note || "")) ||
      normalizeLexicalKey(form) === normalizeLexicalKey("N ga moula na Soninkanxannen xara")
      ? "referent"
      : "corpus";
    return { level: phraseLevel, ...ATTESTATION[phraseLevel], phrase: confirmedPhrase, audio: findAudioInfo(form) };
  }
  const pendingPhrase = phraseMatches[0] || null;

  // 3. Phrases parallèles du corpus
  const sampleMatches = indexedSoninkeMatches("samples", form);
  const confirmedSample = sampleMatches.find((candidate) => !isSamplePending(candidate));
  if (confirmedSample) {
    // Une attestation indépendante confirme la forme, sans modifier le statut
    // propre de la relation candidate du livret (consultable via lookupPhrasebook).
    return { level: "corpus", ...ATTESTATION.corpus, sample: confirmedSample, audio: findAudioInfo(form) };
  }
  const pendingSample = sampleMatches[0] || null;
  if (pendingPhrase) {
    return { level: "review", ...ATTESTATION.review, phrase: pendingPhrase, audio: findAudioInfo(form) };
  }
  if (pendingSample) {
    return { level: "review", ...ATTESTATION.review, sample: pendingSample, audio: findAudioInfo(form) };
  }

  // 4. Enregistrement présent dans l'index de référence
  const audio = findAudioInfo(form);
  if (audio) {
    const level = audio.generated ? "reference" : "referent";
    return { level, ...ATTESTATION[level], audio };
  }

  // 5. Phrase composée grammaticalement dont chaque segment est attesté dans le corpus
  const cleanTokens = String(form || "")
    .replace(/[«»"“”.,!?;:()[\]]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (cleanTokens.length >= 2) {
    let idx = 0;
    let allAttested = true;
    while (idx < cleanTokens.length) {
      let matchedEnd = -1;
      for (let end = Math.min(cleanTokens.length, idx + 4); end > idx; end--) {
        const span = cleanTokens.slice(idx, end).join(" ");
        if (isAttestedSoninkeSpan(span)) {
          matchedEnd = end;
          break;
        }
      }
      if (matchedEnd < 0) {
        allAttested = false;
        break;
      }
      idx = matchedEnd;
    }
    if (allAttested) {
      return { level: "composed", ...ATTESTATION.composed, audio: findAudioInfo(form) };
    }
  }

  return { level: "unknown", ...ATTESTATION.unknown };
}

// Bloc d'affichage SONINKÉ ↓ TRADUCTION FRANÇAISE (jamais l'inverse).
function soninkeBlock(snk, fr, type = null) {
  const cleanSnk = String(snk || "").replace(/[|{}]/g, " ").replace(/\s+/g, " ").trim();
  const cleanFr = String(fr || "").replace(/[|{}]/g, " ").replace(/\s+/g, " ").trim();
  if (!cleanSnk) return "";
  const kind = type || (cleanSnk.split(/\s+/).length > 1 ? "phrase" : "mot");
  return `\n\n{{pair:${cleanSnk}|${cleanFr}|${kind}}}\n\n`;
}

function levelNote() {
  return currentLevel().guidance;
}

function levelLimit(key) {
  return currentLevel()[key] || LEVELS.intermediaire[key];
}

// ════════════════════════════════════════════════════════════
//  FAVORIS — mots, phrases et expressions
// ════════════════════════════════════════════════════════════

function loadFavorites() {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    const list = raw ? JSON.parse(raw) : [];
    state.favorites = Array.isArray(list) ? list.filter((f) => f && f.snk) : [];
  } catch {
    state.favorites = [];
  }
}

function saveFavorites() {
  try { localStorage.setItem(FAVORITES_KEY, JSON.stringify(state.favorites)); } catch {}
}

function favoriteKey(snk, fr) {
  return `${normalizeWord(snk)}|${normalizeWord(fr || "")}`;
}

function isFavorite(snk, fr) {
  const key = favoriteKey(snk, fr);
  return state.favorites.some((f) => favoriteKey(f.snk, f.fr) === key);
}

function toggleFavorite(item) {
  if (!item || !item.snk) return;
  const key = favoriteKey(item.snk, item.fr);
  const index = state.favorites.findIndex((f) => favoriteKey(f.snk, f.fr) === key);
  if (index >= 0) {
    state.favorites.splice(index, 1);
  } else {
    state.favorites.unshift({
      snk: String(item.snk).trim(),
      fr: String(item.fr || "").trim(),
      type: item.type || (String(item.snk).trim().split(/\s+/).length > 1 ? "phrase" : "mot"),
      source: item.source || "SoninkeGPT",
      createdAt: Date.now(),
    });
  }
  saveFavorites();
  syncFavoriteButtons();
  renderFavorites();
  updateFavoritesCount();
}

function updateFavoritesCount() {
  const el = $("#favorites-count");
  if (el) el.textContent = String(state.favorites.length);
}

// ════════════════════════════════════════════════════════════
//  NIVEAU D'APPRENTISSAGE
// ════════════════════════════════════════════════════════════

function setLevel(level, announce = true) {
  if (!LEVELS[level]) return;
  state.level = level;
  try { localStorage.setItem(LEVEL_KEY, level); } catch {}
  $$(".level-option").forEach((btn) => {
    const active = btn.dataset.level === level;
    btn.classList.toggle("active", active);
    if (btn.getAttribute("role") === "radio") btn.setAttribute("aria-checked", active ? "true" : "false");
  });
  const info = $("#settings-level-info");
  if (info) info.textContent = `${currentLevel().hint} ${currentLevel().guidance}`;
  const sidebarBadge = $("#sidebar-level-badge");
  if (sidebarBadge) sidebarBadge.textContent = currentLevel().label;
  if (announce) showVoiceStatus(`Niveau ${currentLevel().label} activé.`, 2400);
}

// ── Utility ──
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

function esc(text) {
  return String(text || "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

function normalizeAudioKey(value) {
  // Identité exacte : NFC, casse et espaces normalisés, mais ñ reste distinct de ɲ.
  return String(value || "")
    .normalize("NFC")
    .replace(/[’‘]/g, "'")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("fr");
}

function registerAudioOrtho(key, info) {
  if (!key || !info) return;
  const matches = state.audioByOrtho.get(key) || [];
  if (!matches.some((item) => item.url === info.url)) matches.push(info);
  state.audioByOrtho.set(key, matches);
}

function normalizeWord(value) {
  // Le tilde de ñ est simplifié en n ; la lettre ɲ reste une lettre distincte.
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’‘]/g, "'")
    .trim()
    .toLocaleLowerCase("fr");
}

// Clé lexicale stricte : conserve les marques de ton pour distinguer les formes
// soninkées, tout en normalisant Unicode, casse, apostrophes et tirets.
function normalizeLexicalKey(value) {
  return String(value || "")
    .normalize("NFC")
    .replace(/[’‘]/g, "'")
    .replace(/-/g, " ")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("fr");
}

// Normalisation orthographique & phonétique : kh↔x, ou↔u, gn/ny↔ɲ, dj↔j, tch↔c. ñ reste distinct.
function normalizeSoninkeOrtho(value) {
  // Retire les marques tonales pour la recherche, mais garde ñ (n) distinct de ɲ (ny).
  return normalizeWord(value)
    .replace(/kh/g, "x")
    .replace(/ɲ/g, "ny")
    .replace(/ŋ/g, "ng")
    .replace(/gn/g, "ny")
    .replace(/tch/g, "c")
    .replace(/dj/g, "j")
    .replace(/ou/g, "u")
    .replace(/gu(?=[ei])/g, "g")
    .replace(/['\-]/g, "");
}

function parseCSV(text, delimiter = ";") {
  const clean = String(text || "").replace(/^\uFEFF/, "");
  // Chemin rapide sans guillemets : équivalent exact du parseur complet
  // (lignes, délimiteur, trim des en-têtes et cellules, lignes vides ignorées).
  if (!clean.includes('"')) {
    const fastRows = [];
    for (const line of clean.split(/\r\n|\r|\n/)) {
      const values = line.split(delimiter);
      if (!values.some((c) => c.trim().length > 0)) continue;
      fastRows.push(values);
    }
    if (!fastRows.length) return [];
    const fastHeaders = fastRows[0].map((h) => h.trim());
    return fastRows.slice(1).map((values) =>
      Object.fromEntries(fastHeaders.map((h, i) => [h, (values[i] || "").trim()]))
    );
  }
  // Parseur complet : les cellules sont reconstruites par tranches du texte
  // source plutôt que caractère par caractère (même résultat, beaucoup plus
  // rapide sur les gros CSV entre guillemets).
  const rows = [];
  let row = [], quoted = false;
  let segmentStart = 0;
  let cellParts = [];
  const flushSegment = (endIndex) => { if (endIndex > segmentStart) cellParts.push(clean.slice(segmentStart, endIndex)); };
  const flushCell = (endIndex) => { flushSegment(endIndex); const value = cellParts.join(""); cellParts = []; return value; };
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === '"') {
      if (quoted && clean[i + 1] === '"') { flushSegment(i); cellParts.push('"'); i++; segmentStart = i + 1; }
      else { flushSegment(i); quoted = !quoted; segmentStart = i + 1; }
    } else if (ch === delimiter && !quoted) {
      row.push(flushCell(i));
      segmentStart = i + 1;
    } else if ((ch === "\n" || ch === "\r") && !quoted) {
      if (ch === "\r" && clean[i + 1] === "\n") i++;
      row.push(flushCell(i));
      segmentStart = i + 1;
      if (row.some((c) => c.trim().length > 0)) rows.push(row);
      row = [];
    }
  }
  if (segmentStart < clean.length || cellParts.length > 0 || row.length > 0) {
    row.push(flushCell(clean.length));
    if (row.some((c) => c.trim().length > 0)) rows.push(row);
  }
  if (!rows.length) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((values) =>
    Object.fromEntries(headers.map((h, i) => [h, (values[i] || "").trim()]))
  );
}

function extractCleanExample(raw) {
  if (!raw) return "";
  const cleaned = String(raw).replace(/\s+/g, " ").trim();
  if (cleaned.length <= 160) return cleaned;
  return cleaned.slice(0, 157).trim() + "…";
}

// ── Local Storage ──
function loadConversations() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    state.conversations = data ? JSON.parse(data) : [];
  } catch {
    state.conversations = [];
  }
}

function saveConversations() {
  try {
    // Ne pas sérialiser les blob URLs éphémères cassées entre sessions
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.conversations));
  } catch {}
}

function getConversation(id) {
  return state.conversations.find((c) => c.id === id);
}

function createConversation(title = null) {
  const conv = {
    id: uid(),
    title: title || "Nouvelle discussion",
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  state.conversations.unshift(conv);
  saveConversations();
  return conv;
}

function deleteConversation(id) {
  state.conversations = state.conversations.filter((c) => c.id !== id);
  saveConversations();
}

// ── Theme (Doré par défaut) ──
function initTheme() {
  // Le stockage peut être indisponible (réglages de confidentialité Safari,
  // navigation privée ou quota). Une préférence de thème ne doit jamais
  // interrompre l'installation des événements de l'application.
  let saved = "light";
  try {
    saved = localStorage.getItem(THEME_KEY) || "light";
  } catch {
    saved = "light";
  }
  try {
    applyTheme(saved);
  } catch {
    document.documentElement.setAttribute("data-theme", "light");
  }
}

function applyTheme(theme) {
  if (theme === "auto") {
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.setAttribute("data-theme", prefersDark ? "dark" : "light");
  } else {
    document.documentElement.setAttribute("data-theme", theme === "dark" ? "dark" : "light");
  }
  try { localStorage.setItem(THEME_KEY, theme); } catch {}
  updateThemeButtons(theme);
}

function updateThemeButtons(theme) {
  $$(".theme-option").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.theme === theme);
  });
}

function toggleTheme() {
  const current = localStorage.getItem(THEME_KEY) || "light";
  applyTheme(current === "light" ? "dark" : "light");
}

// ── Déverrouillage Audio universel (iOS Safari, WKWebView, Android, Desktop) ──
function ensureAudioUnlocked() {
  try {
    if (!state.sharedAudio && typeof Audio !== "undefined") {
      state.sharedAudio = new Audio();
      state.sharedAudio.preload = "auto";
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC && !state.audioCtx) {
      state.audioCtx = new AC();
    }
    if (state.audioCtx && state.audioCtx.state === "suspended") {
      state.audioCtx.resume().catch(() => {});
    }

  } catch {}
}

// ── Recherche d'un audio WAV intégré exact ou par mot ──
// Toutes les lectures audio passent par cet index unique : la voix de référence.
function findAudioInfo(word) {
  const key = normalizeAudioKey(word);
  if (!key) return null;
  if (state.audioByWord.has(key)) return state.audioByWord.get(key);
  if (state.audioByVariant.has(key)) return state.audioByVariant.get(key);
  const ortho = normalizeSoninkeOrtho(word);
  const orthoMatches = ortho ? (state.audioByOrtho.get(ortho) || []) : [];
  if (orthoMatches.length === 1) return orthoMatches[0];
  // Un repli phonétique n'est permis que si une seule identité audio correspond.
  for (const candidate of audioAliasKeys(word)) {
    if (state.audioByWord.has(candidate)) return state.audioByWord.get(candidate);
    if (state.audioByVariant.has(candidate)) return state.audioByVariant.get(candidate);
    const o = normalizeSoninkeOrtho(candidate);
    const matches = o ? (state.audioByOrtho.get(o) || []) : [];
    if (matches.length === 1) return matches[0];
  }
  return null;
}

function audioAliasKeys(word) {
  const base = normalizeAudioKey(word);
  const keys = new Set();
  if (!base) return [];
  const stem = base.replace(/[- ](ye|nde|ŋe|nke)$/, "");
  if (stem && stem !== base) keys.add(stem);
  if (base.endsWith("'")) keys.add(base.slice(0, -1));
  keys.delete(base);
  return [...keys];
}

// Lecture fiable d'une URL WAV (HTMLAudio réutilisé + secours WebAudio)
function playAudioUrl(url) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };

    try {
      ensureAudioUnlocked();
      const player = state.sharedAudio || new Audio();
      state.sharedAudio = player;
      state.currentAudio = player;
      player.pause();
      player.src = url;
      player.onended = () => { state.currentAudio = null; finish(true); };
      player.onerror = () => { state.currentAudio = null; playViaWebAudio(url).then(finish); };
      const p = player.play();
      if (p && typeof p.then === "function") {
        p.catch(() => {
          state.currentAudio = null;
          playViaWebAudio(url).then(finish);
        });
      }
      // Garde-fou de sécurité (12s max par segment)
      setTimeout(() => finish(true), 12000);
    } catch {
      playViaWebAudio(url).then(finish);
    }
  });
}

async function playViaWebAudio(url) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    if (!state.audioCtx) state.audioCtx = new AC();
    if (state.audioCtx.state === "suspended") await state.audioCtx.resume();
    let audioBuffer = state.audioBufferCache.get(url);
    if (!audioBuffer) {
      const res = await fetch(url);
      if (!res.ok) return false;
      const arr = await res.arrayBuffer();
      audioBuffer = await state.audioCtx.decodeAudioData(arr);
      state.audioBufferCache.set(url, audioBuffer);
    }
    return await new Promise((resolve) => {
      const src = state.audioCtx.createBufferSource();
      state.activeSource = src;
      src.buffer = audioBuffer;
      src.connect(state.audioCtx.destination);
      src.onended = () => resolve(true);
      src.start(0);
    });
  } catch {
    return false;
  }
}

// ── Lecture des mots & phrases soninké (WAV intégrés prioritaires + phonétique soninké) ──
let activeAudioBtn = null;

function stopActiveAudio() {
  if (state.currentAudio) {
    try { state.currentAudio.pause(); } catch {}
    state.currentAudio = null;
  }
  if (activeAudioBtn) {
    activeAudioBtn.classList.remove("playing");
    activeAudioBtn = null;
  }
}

function stopSpeech() {
  state.speechToken++;
  try { state.activeSource?.stop(); } catch {}
  state.activeSource = null;
  stopActiveAudio();
  $$(".msg-action-btn.speaking").forEach((b) => b.classList.remove("speaking"));
}

// Assemblage de mots entiers attestés : aucune découpe syllabique devinée.
// Les limites acoustiques de syllabes doivent être alignées et validées avant usage.
function buildSoninkePhraseSegments(phrase) {
  const words = String(phrase || "").replace(/[«»"“”.,!?;:()[\]]/g, " ").trim().split(/\s+/).filter(Boolean);
  const segments = [];
  for (let i = 0; i < words.length;) {
    let match = null;
    for (let end = words.length; end > i; end--) {
      const text = words.slice(i, end).join(" ");
      const info = findAudioInfo(text);
      if (info) { match = { type: "audio", text, url: info.url, end }; break; }
    }
    if (!match) return []; // Ne jamais étiqueter une phrase incomplète comme audio intégral.
    segments.push(match);
    i = match.end;
  }
  return segments;
}

// Segments de référence disponibles, même si certains mots de la phrase n'ont
// pas encore d'enregistrement. Leur ordre et leurs répétitions sont conservés.
function buildAvailableAudioSegments(phrase) {
  const words = String(phrase || "").replace(/[«»"“”.,!?;:()[\]]/g, " ").trim().split(/\s+/).filter(Boolean);
  const found = [];
  for (let i = 0; i < words.length;) {
    let match = null;
    for (let end = Math.min(words.length, i + 4); end > i; end--) {
      const text = words.slice(i, end).join(" ");
      const info = findAudioInfo(text);
      if (info) { match = { type: "audio", text, url: info.url, end }; break; }
    }
    if (match) {
      found.push(match);
      i = match.end;
    } else {
      i++;
    }
  }
  return found;
}

function audioNotice(text) {
  let node = document.querySelector("#audio-notice");
  if (!node) {
    node = document.createElement("div");
    node.id = "audio-notice";
    node.setAttribute("role", "status");
    document.querySelector("#messages-area").append(node);
  }
  node.textContent = text;
}

async function playWordAudio(word, btn = null) {
  ensureAudioUnlocked();
  if (!state.audioMetadataLoaded && typeof ensureAudioMetadataLoaded === "function") {
    try { await ensureAudioMetadataLoaded(); } catch (error) { console.warn("[SoninkeGPT] audio metadata unavailable", error); }
  }

  // Re-clic sur le même bouton : arrêter
  if (btn && activeAudioBtn === btn) {
    stopSpeech();
    return true;
  }

  stopSpeech();
  const token = state.speechToken;
  if (btn) {
    btn.classList.add("playing");
    activeAudioBtn = btn;
  }

  let segments = buildSoninkePhraseSegments(word);
  const isMultiword = String(word || "").trim().split(/\s+/).length > 1;
  const isPartial = !segments.length && isMultiword;
  if (isPartial) segments = buildAvailableAudioSegments(word);
  let playedAny = false;
  if (isPartial && segments.length) {
    audioNotice(`Lecture partielle de « ${word} » : seuls les segments déjà enregistrés sont lus, dans l'ordre de la phrase. Les mots sans audio restent silencieux.`);
  }
  for (const seg of segments) {
    if (token !== state.speechToken) break;
    if (seg.type === "audio") {
      const ok = await playViaWebAudio(seg.url);
      if (ok) playedAny = true;
    }
  }

  if (!segments.length) audioNotice(`Aucun enregistrement de référence disponible pour « ${word} ». Aucune voix de substitution n'est utilisée : l'audio doit être enregistré puis validé.`);
  if (btn && token === state.speechToken && activeAudioBtn === btn) {
    btn.classList.remove("playing");
    activeAudioBtn = null;
  }
  return playedAny;
}

// Extrait les segments disposant déjà d'un audio de référence dans une phrase composée
function extractAvailableAudioSegments(phrase) {
  const found = buildAvailableAudioSegments(phrase);
  const seen = new Set();
  return found.filter((segment) => {
    const key = normalizeWord(segment.text);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function soninkeForms(markdownText) {
  const text = String(markdownText || "");
  const forms = [];
  for (const m of text.matchAll(/\{\{audio:([^}]+)\}\}/g)) forms.push(m[1]);
  for (const m of text.matchAll(/\{\{pair:([^|}]+)\|/g)) forms.push(m[1]);
  for (const m of text.matchAll(/\*\*([^*]+)\*\*/g)) forms.push(m[1]);

  // Repère les mots soninkés écrits directement dans la réponse.
  // Leur lecture reste regroupée derrière l'unique commande de la réponse.
  const stop = new Set(["avec","dans","pour","sans","sous","sur","chez","entre","vers","mais","donc","car","que","qui","quoi","dont","elle","elles","nous","vous","leur","leurs","mon","ton","son","notre","votre","mes","tes","ses","les","des","une","aux","est","sont","être","avoir","fait","faire","mot","mots","sens","comme","plus","très","bien","non","oui","pas","par","tout","tous","cette","ces","cela","ceci","ainsi","alors","quand","comment","pourquoi"]);
  const plain = text
    .replace(/\{\{(?:pair|audio):[^}]+\}\}/g, " ")
    .replace(/\x60{3}[\s\S]*?\x60{3}/g, " ");
  for (const line of plain.split(/\r?\n/)) {
    if (/^\s*\x60{3}/.test(line)) continue;
    const matches = [...line.matchAll(/[A-Za-zÀ-ÿŋñɲ'’-]+/g)]
      .filter(m => m[0].length >= 3 && !stop.has(normalizeAudioKey(m[0])) && findAudioInfo(m[0]));
    const explicit = /(?:soninké|soninke|forme|mot)\s*[:«"“]/i.test(line) ||
      matches.some(({index}) => /[«"“']\s*$/.test(line.slice(0,index)));
    const singleWordLine = matches.length === 1 &&
      line.trim().replace(/^[^A-Za-zÀ-ÿŋñɲ]+|[^A-Za-zÀ-ÿŋñɲ]+$/g, "") === matches[0][0];
    if (matches.length >= 2 || explicit || singleWordLine) {
      for (const match of matches) forms.push(match[0]);
    }
  }

  const unique = [...new Set(forms.map((f) => f.trim()).filter(Boolean))];
  return unique.filter((form) => !isExcludedForm(form) && (findAudioInfo(form) ||
    buildSoninkePhraseSegments(form).length > 0 ||
    PHRASEBOOK.some(p => [p.snk, ...p.alt].some(x => normalizeWord(x) === normalizeWord(form))) ||
    state.entries.some(e => normalizeWord(e.soninke) === normalizeWord(form)) ||
    (form.split(/\s+/).length > 1 && unattestedTokensOf(form).length === 0)));
}

function buildSpeechSegments(text) {
  return soninkeForms(text).flatMap(buildSoninkePhraseSegments);
}

async function speakResponse(text) {
  stopSpeech();
  ensureAudioUnlocked();
  const token = state.speechToken;

  // Les formes {{pair:...}} sont les unités soninké explicitement produites
  // par l'assistant. On les garde dans l'ordre de la réponse, sans lire le français.
  const forms = soninkeForms(text);
  const spoken = new Set();
  let unavailable = 0;
  let played = 0;

  for (const form of forms) {
    if (token !== state.speechToken) return;
    const key = normalizeWord(form);
    if (!key || spoken.has(key)) continue;
    spoken.add(key);

    // Priorité à un enregistrement complet (phrase ou expression), s'il existe.
    const exact = findAudioInfo(form);
    const isMultiword = String(form).trim().split(/\s+/).length > 1;
    const phraseKey = normalizeWord(form);
    const approvedPhrase = PHRASEBOOK.some(p =>
      !/à confirmer|à rechercher|à produire|à valider/i.test(String(p.note || "")) &&
      [p.snk, ...(p.alt || [])].some(candidate => normalizeWord(candidate) === phraseKey)
    ) || state.samples.some(sample => normalizeWord(sample.soninke) === phraseKey);

    // Un enregistrement complet est prioritaire. Sinon, assemblage mot à mot
    // seulement pour une phrase attestée dans le phrasébook/corpus : on ne fabrique
    // pas une phrase grammaticale en juxtaposant arbitrairement des mots connus.
    const segments = exact
      ? [{ type: "audio", text: form, url: exact.url }]
      : (isMultiword && !approvedPhrase)
        ? []
        : buildSoninkePhraseSegments(form);

    // Pas de lecture tronquée : si un seul mot manque, on n'improvise pas le reste.
    if (!segments.length) {
      unavailable++;
      continue;
    }

    for (let i = 0; i < segments.length; i++) {
      if (token !== state.speechToken) return;
      if (!await playViaWebAudio(segments[i].url)) {
        audioNotice("Lecture indisponible : vérifiez le son de l'appareil puis réessayez.");
        return;
      }
      played++;
      // Petite pause entre les mots assemblés ; pause plus longue après une expression.
      if (i < segments.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 110));
      }
    }
    await new Promise(resolve => setTimeout(resolve, 230));
  }

  if (unavailable || !forms.length) {
    audioNotice("Audio de référence manquant pour certaines formes. Aucune prononciation inventée ni voix de substitution : seuls les mots et phrases entièrement couverts par les enregistrements sont lus.");
  } else if (played > 0) {
    audioNotice("Lecture avec les enregistrements de référence disponibles. Les phrases composées sont assemblées mot à mot lorsque aucun audio complet de la phrase n'existe.");
  }
  if (token === state.speechToken) $(".msg-action-btn.speaking").forEach(b => b.classList.remove("speaking"));
}

// Traduction lexicale d'une phrase composée, mot à mot (sans jamais deviner)
function glossSoninkeSpans(form) {
  const words = String(form || "").replace(/[«»"“”.,!?;:()[\]]/g, " ").trim().split(/\s+/).filter(Boolean);
  const parts = [];
  const markerGloss = {
    wa: "inaccompli (action en cours / habituelle)", di: "passé (avec objet)", da: "passé (avec objet)",
    "n'di": "passé (avec objet)", ma: "négation du passé", maxa: "ne… pas (impératif / passé)",
    nta: "négation de l'inaccompli", "yi rini": "futur proche", rini: "futur lointain / à venir",
    "n'ti rini": "négation du futur proche", "n'taxa rini": "négation du futur proche (variante)",
    do: "action en cours", fayi: "en train de", ba: "marque de question",
  };
  let i = 0;
  while (i < words.length) {
    let matched = false;
    for (let end = Math.min(words.length, i + 4); end > i; end--) {
      const span = words.slice(i, end).join(" ");
      const key = normalizeWord(span);
      const entry = state.entries.find((e) => normalizeWord(e.soninke) === key && !isExcludedForm(e.soninke));
      if (entry) { parts.push(`${span} = ${entry.francais.split(";")[0]}`); i = end; matched = true; break; }
      const pron = SONINKE_PRONOUNS.find((p) => p.short === span || p.long === span);
      if (pron) { parts.push(`${span} = ${pron.fr[0]}`); i = end; matched = true; break; }
      if (markerGloss[key] !== undefined) { parts.push(`${span} = ${markerGloss[key]}`); i = end; matched = true; break; }
      const elided = span.match(/^(n'|m'|l'|ŋ')(\S+)$/);
      if (elided) {
        const sub = state.entries.find((e) => normalizeWord(e.soninke) === normalizeWord(elided[2]) && !isExcludedForm(e.soninke));
        if (sub) { parts.push(`${span} = ${sub.francais.split(";")[0]} (avec particule ${elided[1]})`); i = end; matched = true; break; }
      }
    }
    if (!matched) { parts.push(`${words[i]} = (non attesté)`); i++; }
  }
  return parts;
}

function explainFrench(text) {
  const forms = soninkeForms(text);
  return forms.map(form => {
    const key = normalizeWord(form);
    const phrases = PHRASEBOOK.filter(p => [p.snk, ...p.alt].some(x => normalizeWord(x) === key))
      .map(p => p.fr + (isPhrasebookPending(p) ? " (à vérifier avec le référent)" : ""));
    const meanings = state.entries.filter(e => normalizeWord(e.soninke) === key && !isExcludedForm(e.soninke)).map(e => e.francais);
    const direct = [...new Set([...phrases, ...meanings])];
    if (direct.length) return `${form} → ${direct.join(" ; ")}`;
    if (form.split(/\s+/).length > 1) {
      const parts = glossSoninkeSpans(form);
      if (parts.length) return `${form} →\n  ${parts.join("\n  ")}`;
    }
    return `${form} → Sens non documenté — à vérifier avec le référent.`;
  }).join("\n") || "Aucune forme soninké identifiée dans cette réponse.";
}

function syncVoiceReplyUI() {
  const active = !!state.voiceReplies;
  const btn = $("#voice-reply-btn");
  if (btn) {
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  }
  const topBtn = $("#topbar-voice-btn");
  const topLbl = $("#topbar-voice-label");
  if (topBtn) {
    topBtn.classList.toggle("active", active);
    topBtn.setAttribute("aria-pressed", active ? "true" : "false");
  }
  if (topLbl) {
    topLbl.textContent = active ? "Voix activée" : "Voix";
  }
  const sw = $("#voice-replies-switch");
  if (sw) sw.setAttribute("aria-checked", active ? "true" : "false");
}

function setVoiceReplies(enabled, announce = true) {
  ensureAudioUnlocked();
  state.voiceReplies = !!enabled;
  try { localStorage.setItem(VOICE_PREF_KEY, state.voiceReplies ? "1" : "0"); } catch {}
  syncVoiceReplyUI();

  if (!state.voiceReplies) {
    stopSpeech();
  }
  if (announce) {
    showVoiceStatus(
      state.voiceReplies
        ? "Lecture vocale activée : chaque réponse sera lue avec la voix de référence lorsqu'un enregistrement existe."
        : "Lecture vocale automatique désactivée. Les boutons Écouter restent actifs.",
      3200
    );
    if (state.voiceReplies) {
      playReferenceSample();
    }
  }
}

// ── Bandeau d'état de l'Assistant Vocal ──
let voiceStatusTimer = null;

function showVoiceStatus(text, autohideMs = 0, withControls = false) {
  const banner = $("#voice-status");
  const label = $("#voice-status-text");
  const actions = $("#voice-panel-actions");
  const timer = $("#voice-timer");
  if (!banner || !label) return;
  label.textContent = text;
  banner.hidden = false;
  if (actions) actions.hidden = !withControls;
  if (timer) timer.hidden = !withControls;
  clearTimeout(voiceStatusTimer);
  if (autohideMs > 0) {
    voiceStatusTimer = setTimeout(hideVoiceStatus, autohideMs);
  }
}

function hideVoiceStatus() {
  const banner = $("#voice-status");
  const actions = $("#voice-panel-actions");
  const timer = $("#voice-timer");
  if (banner) banner.hidden = true;
  if (actions) actions.hidden = true;
  if (timer) timer.hidden = true;
}

// Libellé du bouton micro : action claire à l'écran, pas seulement une icône.
function setMicLabel(listening) {
  const btn = $("#mic-btn");
  const label = $("#mic-label");
  if (label) label.textContent = listening ? "J'écoute" : "Parler";
  if (btn) {
    const text = listening
      ? "Arrêter l'écoute et envoyer le message vocal"
      : "Assistant vocal soninké : parler";
    btn.setAttribute("aria-label", text);
    btn.setAttribute("title", listening
      ? "Écoute en cours — touchez pour arrêter"
      : "Assistant vocal : écouter, enregistrer et répondre en soninké");
    btn.setAttribute("aria-pressed", listening ? "true" : "false");
  }
}

// ── Assistant Vocal Soninké (Écoute + Enregistrement + Réponse en soninké) ──
function getSpeechRecognition() {
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function updateRecordTimer() {
  const timer = $("#voice-timer");
  if (!timer || !state.recordStartedAt) return;
  const secs = Math.floor((Date.now() - state.recordStartedAt) / 1000);
  const mm = String(Math.floor(secs / 60)).padStart(2, "0");
  const ss = String(secs % 60).padStart(2, "0");
  timer.textContent = `${mm}:${ss}`;
}

function cleanupVoiceResources() {
  clearInterval(state.recordTimerId);
  state.recordTimerId = null;
  state.recordStartedAt = 0;
  if (state.recognition) {
    const r = state.recognition;
    state.recognition = null;
    try { r.onend = null; r.onerror = null; r.stop(); } catch {}
  }
  if (state.mediaStream) {
    try { state.mediaStream.getTracks().forEach((t) => t.stop()); } catch {}
    state.mediaStream = null;
  }
  state.listening = false;
  const mic = $("#mic-btn");
  if (mic) mic.classList.remove("listening", "recording");
  setMicLabel(false);
}

function cancelListening() {
  state.lastTranscript = "";
  if (state.recorder && state.recorder.state === "recording") {
    state.recorder.onstop = null;
    try { state.recorder.stop(); } catch {}
  }
  state.recorder = null;
  state.recordChunks = [];
  cleanupVoiceResources();
  hideVoiceStatus();
}

function finishVoiceSession() {
  if (!state.listening) return;
  const typedOrSpoken = ($("#message-input").value || state.lastTranscript || "").trim();
  const hasRecorder = state.recorder && state.recorder.state === "recording";

  if (hasRecorder) {
    const rec = state.recorder;
    state.recorder = null;
    rec.onstop = () => {
      let voiceUrl = null;
      if (state.recordChunks.length > 0 && typeof Blob !== "undefined" && typeof URL !== "undefined" && URL.createObjectURL) {
        try {
          const blob = new Blob(state.recordChunks, { type: rec.mimeType || "audio/mp4" });
          if (blob.size > 0) voiceUrl = URL.createObjectURL(blob);
        } catch {}
      }
      state.recordChunks = [];
      cleanupVoiceResources();
      hideVoiceStatus();
      deliverVoiceTurn(typedOrSpoken, voiceUrl);
    };
    try {
      rec.stop();
      return;
    } catch {}
  }

  cleanupVoiceResources();
  hideVoiceStatus();
  deliverVoiceTurn(typedOrSpoken, null);
}

async function deliverVoiceTurn(transcript, voiceNoteUrl) {
  let cleanText = String(transcript || "").trim();

  // Si la reconnaissance du navigateur n'a rien transcrit, tenter l'ASR serveur
  // configuré dans voice-config.js. Aucun secret API n'est stocké dans le frontend.
  const apiBase = getConversationalApiBase();
  if (voiceNoteUrl && apiBase) {
    try {
      showVoiceStatus("Transcription vocale en cours…", 0, false);
      const audioResponse = await fetch(voiceNoteUrl);
      if (!audioResponse.ok) throw new Error("audio_unavailable");
      const audioBlob = await audioResponse.blob();
      const extension = audioBlob.type.includes("mp4") ? "m4a"
        : audioBlob.type.includes("ogg") ? "ogg"
        : audioBlob.type.includes("wav") ? "wav"
        : audioBlob.type.includes("mpeg") ? "mp3" : "webm";
      const formData = new FormData();
      formData.append("file", audioBlob, `soninkegpt-utterance.${extension}`);
      // Transmettre au moteur les formes soninkées du lexique actuellement chargé.
      // La liste se met à jour avec le corpus : pas besoin de coder chaque nouveau mot à la main.
      const lexiconHints = Array.isArray(state.entries)
        ? [...new Set(state.entries.map((entry) => String(entry?.soninke || "").trim()).filter((word) => word && word.length <= 80))]
        : [];
      formData.append("vocabulary", lexiconHints.join(String.fromCharCode(10)).slice(0, 50000));
      const response = await fetch(`${apiBase}/api/process-voice`, {
        method: "POST",
        body: formData,
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.detail || "transcription_failed");
      const serverTranscript = String(payload.text || "").trim();
      if (serverTranscript) cleanText = serverTranscript;
      if (cleanText) {
        const input = $("#message-input");
        if (input) {
          input.value = cleanText;
          autoResize(input);
          updateSendButton();
        }
        showVoiceStatus(
          `Transcription : « ${cleanText} ». Vérifiez-la ; envoi de la question…`,
          2200,
          false
        );
      }
    } catch (error) {
      const detail = String(error?.message || "");
      showVoiceStatus(
        detail && !["audio_unavailable", "transcription_failed", "Failed to fetch"].includes(detail)
          ? detail
          : "La transcription serveur est indisponible. Vous pouvez saisir votre phrase au clavier.",
        4200
      );
    }
  }

  if (cleanText) {
    submitMessage(cleanText, { forceVoiceReply: true, voiceNoteUrl });
  } else if (voiceNoteUrl) {
    sendRecordedVoiceMessage(voiceNoteUrl);
  } else {
    showVoiceStatus("Aucun son détecté. Parlez près du micro ou écrivez votre question.", 3200);
  }
}

async function startListening() {
  ensureAudioUnlocked();
  stopSpeech();

  state.listening = true;
  state.lastTranscript = "";
  state.recordChunks = [];
  state.recordStartedAt = Date.now();
  updateRecordTimer();
  state.recordTimerId = setInterval(updateRecordTimer, 500);

  const mic = $("#mic-btn");
  const input = $("#message-input");
  if (mic) mic.classList.add("listening");
  setMicLabel(true);
  showVoiceStatus("J'écoute et j'enregistre. Parlez en français ou en soninké.", 0, true);

  let hasAnyCapture = false;

  // 1. Démarrer l'enregistrement vocal réel (MediaRecorder) si supporté
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== "undefined") {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!state.listening) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      state.mediaStream = stream;
      let options = undefined;
      if (typeof MediaRecorder.isTypeSupported === "function") {
        for (const mime of ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg"]) {
          if (MediaRecorder.isTypeSupported(mime)) { options = { mimeType: mime }; break; }
        }
      }
      const recorder = options ? new MediaRecorder(stream, options) : new MediaRecorder(stream);
      state.recorder = recorder;
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) state.recordChunks.push(ev.data);
      };
      recorder.start(250);
      hasAnyCapture = true;
      if (mic) mic.classList.add("recording");
    } catch {
      // L'utilisateur ou le navigateur n'a pas ouvert MediaRecorder — on tente SpeechRecognition seul
    }
  }

  // 2. Démarrer la reconnaissance vocale en direct en parallèle
  // Quand l’API serveur est configurée, ne pas laisser la reconnaissance du navigateur
  // (forcée en fr-FR) afficher/valider une transcription française à la place du soninké.
  // On enregistre l’audio puis on confie la transcription au backend.
  const serverApiBase = String(window.SONINKEGPT_API_BASE || "").trim();
  const SR = serverApiBase ? null : getSpeechRecognition();
  if (SR && state.listening) {
    try {
      const recognition = new SR();
      state.recognition = recognition;
      recognition.lang = "fr-FR";
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 2;

      recognition.onresult = (event) => {
        let transcript = "";
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        state.lastTranscript = transcript.trim();
        if (state.lastTranscript) {
          input.value = state.lastTranscript;
          autoResize(input);
          updateSendButton();
          showVoiceStatus(`« ${state.lastTranscript} »`, 0, true);
        }
        if (event.results[event.results.length - 1].isFinal && state.lastTranscript) {
          finishVoiceSession();
        }
      };

      recognition.onerror = (e) => {
        // Si MediaRecorder enregistre déjà, on continue l'enregistrement vocal sans couper !
        if (state.recorder && state.recorder.state === "recording") {
          showVoiceStatus("Enregistrement en cours. Appuyez sur Envoyer quand vous avez terminé.", 0, true);
          return;
        }
        cleanupVoiceResources();
        if (e.error === "not-allowed") {
          showVoiceStatus("Autorisez l'accès au microphone dans les réglages du navigateur.", 4200);
        } else {
          showVoiceStatus("Touchez à nouveau le micro et parlez clairement.", 3400);
        }
      };

      recognition.onend = () => {
        if (state.listening && state.lastTranscript) {
          finishVoiceSession();
        } else if (state.listening && !(state.recorder && state.recorder.state === "recording")) {
          cleanupVoiceResources();
          showVoiceStatus("Écoute terminée. Touchez le micro pour reparler.", 2800);
        }
      };

      recognition.start();
      hasAnyCapture = true;
    } catch {}
  }

  if (!hasAnyCapture) {
    cleanupVoiceResources();
    showVoiceStatus("Lecture vocale activée. Écrivez votre question : la réponse sera lue avec la voix de référence.", 4200);
    setVoiceReplies(true, false);
    input.focus();
  }
}

// ── Moteur linguistique & recherche sur 100% des données du dépôt ──
function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const curr = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = curr;
  }
  return prev[b.length];
}

// Formes canoniques françaises courantes (pluriels, féminins, conjugaisons usuelles)
const FR_IRREGULAR_MAP = {
  "suis": "être", "es": "être", "est": "être", "sommes": "être", "etes": "être", "sont": "être", "etais": "être", "etait": "être", "etaient": "être", "ete": "être",
  "ai": "avoir", "as": "avoir", "a": "avoir", "avons": "avoir", "avez": "avoir", "ont": "avoir", "avais": "avoir", "avait": "avoir", "avaient": "avoir", "eu": "avoir",
  "vais": "aller", "vas": "aller", "va": "aller", "allons": "aller", "allez": "aller", "vont": "aller", "allais": "aller", "allait": "aller", "alle": "aller", "allee": "aller", "alles": "aller", "allees": "aller", "irai": "aller", "iras": "aller", "ira": "aller", "irons": "aller", "irez": "aller", "iront": "aller",
  "pars": "partir", "part": "partir", "partons": "partir", "partez": "partir", "partent": "partir", "partais": "partir", "partait": "partir", "parti": "partir", "partie": "partir", "partis": "partir", "parties": "partir", "partirai": "partir", "partiras": "partir", "partira": "partir", "partirons": "partir", "partirez": "partir", "partiront": "partir",
  "viens": "venir", "vient": "venir", "venons": "venir", "venez": "venir", "viennent": "venir", "venais": "venir", "venait": "venir", "venu": "venir", "venue": "venir", "venus": "venir", "venues": "venir", "viendrai": "venir", "viendras": "venir", "viendra": "venir", "viendrons": "venir", "viendrez": "venir", "viendront": "venir",
  "bois": "boire", "boit": "boire", "buvons": "boire", "buvez": "boire", "boivent": "boire", "buvais": "boire", "buvait": "boire", "bu": "boire", "bue": "boire", "boirai": "boire", "boiras": "boire", "boira": "boire", "boirons": "boire", "boirez": "boire", "boiront": "boire",
  "vois": "voir", "voit": "voir", "voyons": "voir", "voyez": "voir", "voient": "voir", "voyais": "voir", "voyait": "voir", "vu": "voir", "vue": "voir", "verrai": "voir", "verras": "voir", "verra": "voir", "verrons": "voir", "verrez": "voir",
  "prends": "prendre", "prend": "prendre", "prenons": "prendre", "prenez": "prendre", "prennent": "prendre", "prenais": "prendre", "prenait": "prendre", "pris": "prendre", "prise": "prendre", "prendrai": "prendre", "prendras": "prendre", "prendra": "prendre",
  "comprends": "comprendre", "comprend": "comprendre", "comprenons": "comprendre", "comprenez": "comprendre", "comprennent": "comprendre", "compris": "comprendre",
  "apprends": "apprendre", "apprend": "apprendre", "apprenons": "apprendre", "apprenez": "apprendre", "apprennent": "apprendre", "appris": "apprendre",
  "dors": "dormir", "dort": "dormir", "dormons": "dormir", "dormez": "dormir", "dorment": "dormir", "dormais": "dormir", "dormait": "dormir", "dormi": "dormir", "dormirai": "dormir", "dormira": "dormir",
  "ecris": "ecrire", "ecrit": "ecrire", "ecrivons": "ecrire", "ecrivez": "ecrire", "ecrivent": "ecrire", "ecrivais": "ecrire", "ecrivait": "ecrire", "ecrirai": "ecrire", "ecrira": "ecrire",
  "dis": "dire", "dit": "dire", "disons": "dire", "dites": "dire", "disent": "dire", "disais": "dire", "disait": "dire", "dirai": "dire", "dira": "dire",
  "mets": "mettre", "met": "mettre", "mettons": "mettre", "mettez": "mettre", "mettent": "mettre", "mis": "mettre", "mise": "mettre",
  "promets": "promettre", "promet": "promettre", "promis": "promettre",
  "ouvres": "ouvrir", "ouvre": "ouvrir", "ouvrons": "ouvrir", "ouvrez": "ouvrir", "ouvrent": "ouvrir", "ouvert": "ouvrir", "ouverte": "ouvrir",
  "offres": "offrir", "offre": "offrir", "offrons": "offrir", "offrez": "offrir", "offrent": "offrir", "offert": "offrir", "offerte": "offrir",
  "cours": "courir", "court": "courir", "courons": "courir", "courez": "courir", "courent": "courir", "couru": "courir", "courrai": "courir", "courra": "courir",
  "veux": "vouloir", "veut": "vouloir", "voulons": "vouloir", "voulez": "vouloir", "veulent": "vouloir", "voulais": "vouloir", "voulait": "vouloir", "voulu": "vouloir", "voudrai": "vouloir", "voudra": "vouloir",
  "peux": "pouvoir", "peut": "pouvoir", "pouvons": "pouvoir", "pouvez": "pouvoir", "peuvent": "pouvoir", "pu": "pouvoir",
  "sais": "savoir", "sait": "savoir", "savons": "savoir", "savez": "savoir", "savent": "savoir", "su": "savoir",
  "connais": "connaitre", "connait": "connaitre", "connaissons": "connaitre", "connaissez": "connaitre", "connaissent": "connaitre", "connu": "connaitre",
  "vends": "vendre", "vend": "vendre", "vendons": "vendre", "vendez": "vendre", "vendent": "vendre", "vendu": "vendre",
  "attends": "attendre", "attend": "attendre", "attendons": "attendre", "attendez": "attendre", "attendent": "attendre", "attendu": "attendre",
  "entends": "entendre", "entend": "entendre", "entendons": "entendre", "entendez": "entendre", "entendent": "entendre", "entendu": "entendre",
  "reponds": "repondre", "repond": "repondre", "repondons": "repondre", "repondez": "repondre", "repondent": "repondre", "repondu": "repondre",
  "descends": "descendre", "descend": "descendre", "descendons": "descendre", "descendez": "descendre", "descendent": "descendre", "descendu": "descendre", "descendue": "descendre",
  "perds": "perdre", "perd": "perdre", "perdons": "perdre", "perdez": "perdre", "perdent": "perdre", "perdu": "perdre",
  "mords": "mordre", "mord": "mordre", "mordons": "mordre", "mordez": "mordre", "mordent": "mordre", "mordu": "mordre",
  "bats": "battre", "bat": "battre", "battons": "battre", "battez": "battre", "battent": "battre", "battu": "battre",
  "combats": "combattre", "combat": "combattre", "combattu": "combattre",
  "traduis": "traduire", "traduit": "traduire", "traduisons": "traduire", "traduisez": "traduire", "traduisent": "traduire",
  "ris": "rire", "rit": "rire", "rions": "rire", "riez": "rire", "rient": "rire", "ri": "rire",
  "assois": "asseoir", "assoit": "asseoir", "assieds": "asseoir", "assied": "asseoir", "asseyons": "asseoir", "asseyez": "asseoir", "assoient": "asseoir", "assis": "asseoir", "assise": "asseoir",
  "couds": "coudre", "coud": "coudre", "cousons": "coudre", "cousez": "coudre", "cousent": "coudre", "cousu": "coudre",
  "eteins": "eteindre", "eteint": "eteindre", "eteignons": "eteindre", "eteignez": "eteindre", "eteignent": "eteindre",
  "crains": "craindre", "craint": "craindre", "craignons": "craindre", "craignez": "craindre", "craignent": "craindre",
  "fais": "faire", "fait": "faire", "faisons": "faire", "faites": "faire", "font": "faire", "ferai": "faire", "fera": "faire",
  "dois": "devoir", "doit": "devoir", "devons": "devoir", "devez": "devoir", "doivent": "devoir", "du": "devoir",
  "lis": "lire", "lit": "lire", "lisons": "lire", "lisez": "lire", "lisent": "lire", "lu": "lire",
  "vis": "vivre", "vit": "vivre", "vivons": "vivre", "vivez": "vivre", "vivent": "vivre", "vecu": "vivre",
  "nais": "naitre", "nait": "naitre", "naissons": "naitre", "naissent": "naitre", "ne": "naitre", "nee": "naitre",
  "suis_v": "suivre",
  "yeux": "œil", "chevaux": "cheval", "enfants": "enfant", "femmes": "femme", "hommes": "homme",
  "maisons": "maison", "jours": "jour", "mots": "mot", "parents": "père", "mamans": "mère", "papas": "papa",
  "livres": "livre", "cahiers": "cahier", "lettres": "lettre", "villages": "village", "marches": "marche",
  "oiseaux": "oiseau", "animaux": "animal", "fruits": "fruit", "arbres": "arbre", "chiens": "chien",
  "poissons": "poisson", "dents": "dent", "mains": "main", "pieds": "pied", "etoiles": "etoile", "nuages": "nuage",
  "freres": "frere", "soeurs": "soeur", "epouses": "epouse", "familles": "famille", "ecoles": "ecole",
};

function candidateWordForms(rawTerm) {
  const n = normalizeWord(rawTerm);
  const forms = new Set([n]);
  const pushVerbForms = (stem) => {
    if (!stem || stem.length < 2) return;
    forms.add(stem + "er");
    forms.add(stem + "re");
    forms.add(stem + "ir");
    if (/[eiué]$/.test(stem)) forms.add(stem + "r");
  };
  if (FR_IRREGULAR_MAP[n]) forms.add(normalizeWord(FR_IRREGULAR_MAP[n]));
  if (n.length > 3 && n.endsWith("s")) forms.add(n.slice(0, -1));
  if (n.length > 3 && n.endsWith("x")) forms.add(n.slice(0, -1));
  if (n.length > 6 && n.endsWith("aient")) pushVerbForms(n.slice(0, -5));
  if (n.length > 5 && (n.endsWith("ais") || n.endsWith("ait") || n.endsWith("ant"))) pushVerbForms(n.slice(0, -3));
  if (n.length > 5 && (n.endsWith("ions") || n.endsWith("iez"))) pushVerbForms(n.slice(0, -4));
  if (n.length > 4 && (n.endsWith("erai") || n.endsWith("eras") || n.endsWith("erez"))) forms.add(n.replace(/(rai|ras|rez)$/, "re"));
  if (n.length > 4 && /(rai|ras|ra|rons|rez|ront)$/.test(n)) forms.add(n.replace(/(rai|ras|ra|rons|rez|ront)$/, "re"));
  if (n.length > 4 && n.endsWith("es")) { forms.add(n.slice(0, -2)); pushVerbForms(n.slice(0, -2)); }
  if (n.length > 4 && n.endsWith("ent")) pushVerbForms(n.slice(0, -3));
  if (n.length > 4 && n.endsWith("ons")) pushVerbForms(n.slice(0, -3));
  if (n.length > 4 && n.endsWith("ez")) pushVerbForms(n.slice(0, -2));
  if (n.length > 4 && (n.endsWith("ee") || n.endsWith("ees"))) forms.add(n.replace(/ees?$/, "er"));
  if (n.length > 3 && n.endsWith("e")) { forms.add(n.slice(0, -1) + "er"); forms.add(n.slice(0, -1)); forms.add(n.slice(0, -1) + "r"); }
  if (n.length > 4 && (n.endsWith("is") || n.endsWith("it"))) { forms.add(n.slice(0, -1)); forms.add(n.slice(0, -2)); }
  // Suffixes morphologiques soninké courants (-ke défini, -nu/-u pluriel, -nde/-ye/-ni)
  if (n.length > 4 && (n.endsWith("-nde") || n.endsWith("-ye"))) forms.add(n.replace(/-(nde|ye)$/, ""));
  if (n.length > 4 && n.endsWith("ni")) forms.add(n.slice(0, -2));
  if (n.length > 4 && n.endsWith("nu")) forms.add(n.slice(0, -2));
  // Chaque forme dérivée repasse par la table des verbes irréguliers (viendras → viendra → venir)
  for (const f of [...forms]) {
    if (FR_IRREGULAR_MAP[f]) forms.add(normalizeWord(FR_IRREGULAR_MAP[f]));
  }
  return [...forms].filter(Boolean);
}

// Score de priorité lexicale : référent + audio > référent > corpus + audio > source externe
const PREFERRED_SONINKE_LEMMAS = new Set([
  "ka", "saxa", "maro", "maro ke", "lemine", "lemine ke", "xati", "xati ke", "lettra", "lettra ke",
  "baaba", "saaxe", "yaxare", "yake", "yugo", "kiine", "kore", "debe", "yigande", "kissima",
  "daga", "ri", "yige", "mini", "sefe", "goli", "safa", "wori", "faye", "xanu", "wutu", "dema",
  "muru", "sore", "taxu", "kunyi", "suge", "rege", "wu", "tuma", "ko", "ku", "tu", "faamu",
  "wurebandi", "mula", "xobo", "gage", "kini", "ji", "tiye", "nexe", "kitabe", "kaye", "lekolu",
  "lenki", "daru", "kumbene", "koota su", "waxati su", "abada", "kere", "no"
]);

function scoreCorpusEntry(entry, directKey = "") {
  if (!entry) return -999;
  if (isExcludedForm(entry.soninke)) return -500;
  let score = 0;
  const snkNorm = normalizeWord(entry.soninke);
  const frNorm = normalizeWord(entry.francais);
  const statut = String(entry.statut || "");
  if (directKey && snkNorm === directKey) score += 1000;
  // Une traduction française exactement égale à la requête doit primer sur un
  // mot seulement inclus dans un sens composé (chien ≠ chien du fusil).
  // Les articles français initiaux sont neutralisés pour comparer « le chien »
  // à la requête « chien », sans accepter « chien du fusil ».
  // Les parenthèses peuvent porter un complément qui distingue un homonyme
  // (« chien (du fusil) ») : ne pas les supprimer pour une correspondance exacte.
  const exactFrenchSense = String(entry.francais || "")
    .split(/[;/,]/)
    .map((sense) => normalizeWord(sense))
    .some((sense) =>
      sense.replace(/^(?:le|la|les|un|une|l'|du|des|de la|de l')\s*/, "") === directKey
    );
  if (directKey && exactFrenchSense) score += 1000;
  else if (directKey && frNorm === directKey) score += 120;
  if (/valide_par_referent|fourni_par_referent/i.test(statut)) score += 60;
  else if (!entry.isCandidate && !/a_verifier|externe/i.test(statut)) score += 30;
  else score -= 15;
  if (findAudioInfo(entry.soninke)) score += 35;
  if (PREFERRED_SONINKE_LEMMAS.has(snkNorm)) score += 28;
  if (/verbe_gerondif|nom_d_action/i.test(entry.categorie || "") && (!directKey || snkNorm !== directKey)) score -= 18;
  return score;
}

// Meilleure entrée attestée d'une recherche lexicale, filtrable par catégorie
// opts.definite : privilégie la forme définie attestée « … ke » (le riz → maro ke, l'enfant → lemine ke)
// opts.directKey : le mot recherché (renforce exactement le sens demandé et écarte le bruit des exemples)
// opts.strictContent : n'accepte que les correspondances exactes/proches (jamais le fouilli des exemples)
function bestSoninkeEntry(lookup, preferredCategory = "", opts = {}) {
  const pool = (opts.strictContent
    ? [...(lookup?.exact || []), ...(lookup?.starts || [])]
    : [...(lookup?.exact || []), ...(lookup?.starts || []), ...(lookup?.contains || [])]
  ).filter((e) => e && !isExcludedForm(e.soninke));
  if (!pool.length) return null;
  const catRegex = preferredCategory ? new RegExp(preferredCategory, "i") : null;
  // Les entrées validées peuvent ne pas encore avoir de catégorie renseignée.
  // Les conserver dans le classement évite qu'un homonyme mieux catégorisé
  // supplante un sens français exact (ex. « Chien » → wulle).
  const primary = catRegex
    ? pool.filter((e) => catRegex.test(e.categorie || "") || !String(e.categorie || "").trim())
    : pool;
  const directKey = normalizeWord(opts.directKey || "");
  const ranked = (primary.length ? primary : pool).slice()
    .sort((a, b) => scoreCorpusEntry(b, directKey) - scoreCorpusEntry(a, directKey));
  if (opts.definite) {
    const def = ranked.find((e) => /\s+ke$/i.test(String(e.soninke).trim()) && /referent/i.test(String(e.statut || "")));
    if (def) return def;
  }
  return ranked[0] || null;
}

function splitSenses(francais) {
  return String(francais || "")
    .split(/[;/,]/)
    .map((s) => normalizeWord(s))
    .filter(Boolean);
}

function lookupTerm(term) {
  const directKey = normalizeWord(term);
  const directLexicalKey = normalizeLexicalKey(term);

  // N'utiliser l'index rapide que s'il correspond à la taille courante.
  // Si des fixtures ou une mise à jour ajoutent des entrées après l'indexation,
  // le balayage complet ci-dessous reste le chemin de repli sans reconstruction
  // coûteuse à chaque mutation.
  const indexIsCurrent = state.attestationIndexes?.entriesLength === state.entries.length;
  // Recherche directe indexée des formes soninkées et de leurs variantes.
  const indexedExact = indexIsCurrent
    ? state.attestationIndexes?.entriesByLexical?.get(directLexicalKey)
    : null;
  if (Array.isArray(indexedExact) && indexedExact.length) {
    const exact = indexedExact
      .filter(entry => entry && !isExcludedForm(entry.soninke))
      .sort((a, b) => scoreCorpusEntry(b, directKey) - scoreCorpusEntry(a, directKey));
    return { exact: exact.slice(0, 10), starts: [], contains: [] };
  }

  const exactToneDirect = [];
  const forms = candidateWordForms(term);
  const ortho = normalizeSoninkeOrtho(term);
  const exactDirect = [], exactStemmed = [], starts = [], contains = [];

  const searchableEntries = indexIsCurrent ? state.attestationIndexes?.entrySearch : null;
  for (const e of state.entries) {
    if (isExcludedForm(e.soninke)) continue;
    const cachedSearch = searchableEntries?.get(e) || null;
    const snk = cachedSearch?.snk ?? normalizeWord(e.soninke);
    const snkLexicalKey = cachedSearch?.snkLexicalKey ?? normalizeLexicalKey(e.soninke);
    const snkOrtho = cachedSearch?.snkOrtho ?? normalizeSoninkeOrtho(e.soninke);
    const frFull = cachedSearch?.frFull ?? normalizeWord(e.francais);
    const frBare = cachedSearch?.frBare ?? frFull.replace(/^(?:le\s|la\s|les\s|un\s|une\s|l'|d'|du\s|des\s|de la\s|de\s)/, "");
    const senses = cachedSearch?.senses ?? splitSenses(e.francais);
    const synonyms = cachedSearch?.synonyms ?? String(e.synonymes_fr || "").split(/[;,|\n]/).map(normalizeWord).filter(Boolean);
    const variants = cachedSearch?.variants ?? String(e.variantes || "").split(/[;,|]/).map(normalizeWord).filter(Boolean);
    const lexicalVariants = cachedSearch?.lexicalVariants ?? String(e.variantes || "").split(/[;,|]/).map(normalizeLexicalKey).filter(Boolean);

    if (snkLexicalKey === directLexicalKey || lexicalVariants.includes(directLexicalKey)) {
      exactToneDirect.push(e);
    }

    if (snk === directKey || frFull === directKey || variants.includes(directKey) || synonyms.includes(directKey)) {
      exactDirect.push(e);
      continue;
    }

    const isExact =
      forms.some((f) => snk === f || frFull === f || frBare === f || senses.includes(f) || variants.includes(f) || synonyms.includes(f)) ||
      (ortho.length >= 2 && snkOrtho === ortho);

    if (isExact) {
      exactStemmed.push(e);
      continue;
    }

    const allTokens = cachedSearch?.allTokens ?? [
      ...snk.split(/\s+/),
      ...frFull.split(/[\s,;()/']+/),
      ...frBare.split(/[\s,;()/']+/),
      ...synonyms.flatMap((v) => v.split(/\s+/)),
      ...variants.flatMap((v) => v.split(/\s+/)),
    ].filter(Boolean);

    if (forms.some((f) => f.length >= 2 && (snk.startsWith(f) || frFull.startsWith(f) || frBare.startsWith(f) || allTokens.includes(f)))) {
      starts.push(e);
    } else if (forms.some((f) => f.length >= 3 && (snk.includes(f) || frFull.includes(f) || frBare.includes(f) || synonyms.some((synonym) => synonym.includes(f)) || (cachedSearch?.exempleNorm ?? normalizeWord(e.exemple_original || "")).includes(f)))) {
      contains.push(e);
    }
  }

  // Même les correspondances lexicales exactes sans diacritiques doivent
  // classer une validation référent au-dessus d'un candidat homographe.
  exactToneDirect.sort((a, b) => scoreCorpusEntry(b, directKey) - scoreCorpusEntry(a, directKey));
  exactDirect.sort((a, b) => scoreCorpusEntry(b, directKey) - scoreCorpusEntry(a, directKey));
  exactStemmed.sort((a, b) => scoreCorpusEntry(b, directKey) - scoreCorpusEntry(a, directKey));
  starts.sort((a, b) => scoreCorpusEntry(b, directKey) - scoreCorpusEntry(a, directKey));
  contains.sort((a, b) => scoreCorpusEntry(b, directKey) - scoreCorpusEntry(a, directKey));

  const exact = exactToneDirect.length ? exactToneDirect : [...exactDirect, ...exactStemmed];
  return {
    exact: exact.slice(0, 10),
    starts: starts.slice(0, 8),
    contains: contains.slice(0, 8),
  };
}

function lookupPhrasebook(term) {
  const forms = candidateWordForms(term);
  const ortho = normalizeSoninkeOrtho(term);
  const hasToneMark = hasExplicitToneMark(term);
  const matched = PHRASEBOOK.filter((p) => {
    const frN = normalizeWord(p.fr);
    const soninkeForms = [p.snk, ...(p.alt || [])];
    // Le rapprochement ñ/ɲ est un alias de recherche historique ; les formes
    // et les clés audio restent distinctes dans les données et les index.
    const exactSoninke = soninkeForms.some((form) => matchesSoninkeForm(form, term));
    const frenchMatch = forms.some((form) => frN === form);
    // Les marques tonales explicites distinguent les formes. Une recherche
    // sans ton peut élargir aux variantes orthographiques, sans les fusionner.
    const orthographicMatch = !hasToneMark && ortho.length >= 3 &&
      soninkeForms.some((form) => normalizeSoninkeOrtho(form) === ortho);
    return frenchMatch || exactSoninke || orthographicMatch;
  });
  const byRelation = new Map();
  for (const p of matched) {
    // Conserver les tons et séparer les relations confirmées des candidates :
    // une traduction à vérifier ne doit jamais contaminer une autre relation.
    // Une relation = une forme, un sens français et un statut. Ne pas concaténer
    // des sens distincts : cela ferait perdre leur contexte et rendrait la recherche
    // incapable de proposer proprement les différentes acceptions.
    const key = [
      normalizeLexicalKey(p.snk),
      normalizeWord(p.fr),
      isPhrasebookPending(p) ? "pending" : "confirmed"
    ].join("|");
    if (!byRelation.has(key)) {
      byRelation.set(key, { snk: p.snk, fr: p.fr, alt: [...(p.alt || [])], note: p.note });
    } else {
      const existing = byRelation.get(key);
      for (const alternative of (p.alt || [])) {
        if (!existing.alt.some((value) => normalizeLexicalKey(value) === normalizeLexicalKey(alternative))) {
          existing.alt.push(alternative);
        }
      }
    }
  }
  return [...byRelation.values()];
}

// ════════════════════════════════════════════════════════════
//  GRAMMAIRE SONINKÉ — composition de phrases à partir du lexique
//  (Sujet + Auxiliaire/Marqueur + Objet + Verbe / Sujet + Verbe + Complément)
//  Chaque forme produite n'utilise QUE des mots attestés du corpus ;
//  tout mot absent est signalé explicitement, jamais inventé.
// ════════════════════════════════════════════════════════════

function capitalizeFirst(text) {
  const s = String(text || "").trim();
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

const SONINKE_PRONOUNS = [
  { person: "1s", fr: ["je", "j'"],          short: "n",  long: "nke",  longAccent: "nké" },
  { person: "2s", fr: ["tu", "t'"],          short: "an", long: "anke", longAccent: "anké" },
  { person: "3s", fr: ["il", "elle", "on"],  short: "a",  long: "ake",  longAccent: "aké" },
  { person: "1p", fr: ["nous"],              short: "o",  long: "oku",  longAccent: "oku" },
  { person: "2p", fr: ["vous"],              short: "xa", long: "xaku", longAccent: "xaku" },
  { person: "3p", fr: ["ils", "elles"],      short: "i",  long: "iku",  longAccent: "iku" },
];

// Marqueurs attestés dans le corpus (SNK-GRM-0013..0033 du lexique)
const SONINKE_TENSE_RULES = {
  imperfective:    { aux: "wa",        label: "inaccompli (présent habituel / action en cours)", detail: "wa + verbe en -ni/-na/-ne/-no/-nu" },
  past:            { aux: "n'di",      label: "accompli (passé)",                                detail: "n'di / da + objet + n' + verbe à sa base" },
  future:          { aux: "yi rini",   label: "futur proche",                                    detail: "yi rini + verbe à sa base" },
  futureFar:       { aux: "rini",      label: "futur lointain",                                  detail: "rini + verbe à sa base" },
  imperfectiveNeg: { aux: "nta",       label: "négation de l'inaccompli",                        detail: "nta + verbe en -ni/-na/-ne/-no/-nu" },
  pastNeg:         { aux: "ma",        label: "négation du passé",                               detail: "ma + verbe à sa base (variante attestée : maxa)" },
  futureNearNeg:   { aux: "n'ti rini", label: "négation du futur proche",                        detail: "n'ti rini (variante : n'taxa rini) + verbe en -ni/-na/-ne/-no/-nu" },
};

// Particule nasale n' devant le verbe à l'accompli transitif (attesté : « Anké n'di maro n'yiga »)
// m' devant b/f/m, l' devant r, ŋ' devant w (SNK-GRM-0028..0031)
function combineNasalParticle(verb) {
  const w = String(verb || "").trim();
  if (!w) return "";
  if (/^[bfm]/i.test(w)) return "m'" + w;
  if (/^r/i.test(w)) return "l'" + w;
  if (/^w/i.test(w)) return "ŋ'" + w;
  return "n'" + w;
}

// Forme inaccomplie attestée : daga → dagana, yige → yigene, mini → minini…
function imperfectiveEntryOf(verbBare) {
  const snkNorm = normalizeWord(String(verbBare || "").trim());
  if (!snkNorm) return null;
  const pool = state.attestationIndexes?.entriesLength === state.entries.length && Array.isArray(state.attestationIndexes?.gerundifEntries)
    ? state.attestationIndexes.gerundifEntries
    : state.entries;
  for (const e of pool) {
    if (!/verbe_gerondif/i.test(e.categorie || "")) continue;
    const m = normalizeWord(e.francais || "").match(/inaccompli de ([a-zàâäçéèêëîïôöùûüœ' -]+)\)?\s*$/i);
    if (m && m[1].trim() === snkNorm) return e;
  }
  return null;
}

function imperfectiveFormOf(verbBare) {
  // Phase 2 : aucune flexion fabriquée. Sans forme inaccomplie attestée
  // dans le lexique (verbe_gerondif), la composition est refusée.
  const entry = imperfectiveEntryOf(verbBare);
  return entry ? String(entry.soninke).trim() : "";
}

// Jeton autorisé dans une phrase composée : attesté, pronom, marqueur ou forme élidée n'/m'/l'/ŋ'
function isComposedTokenAttested(token) {
  const tok = String(token || "").trim();
  if (!tok) return false;
  if (isAttestedSoninkeSpan(tok)) return true;
  if (SONINKE_PRONOUNS.some((p) => p.short === tok || p.long === tok)) return true;
  if (["wa", "di", "da", "ma", "maxa", "nta", "do", "fayi", "ba"].includes(tok)) return true;
  const elided = tok.match(/^(n'|m'|l'|ŋ')(\S+)$/);
  if (elided) {
    if (["di", "da"].includes(elided[2])) return true;
    if (isAttestedSoninkeSpan(elided[2])) return true;
  }
  return false;
}

// Un mot présent dans le lexique peut être utilisé même si sa traduction reste
// candidate/externe à vérifier. Sa présence ne le transforme pas en forme validée.
function isKnownLexicalSpan(token) {
  const key = normalizeWord(token);
  if (!key) return false;
  if (state.entries.some((e) => !isExcludedForm(e.soninke) && normalizeWord(e.soninke) === key)) return true;
  if (PHRASEBOOK.some((p) => [p.snk, ...(p.alt || [])].some((form) => normalizeWord(form) === key))) return true;
  return false;
}

// Vérifie chaque segment : une entrée lexicale candidate reste utilisable,
// avec son statut conservé, au lieu de bloquer toute la phrase.
function unattestedTokensOf(sentence) {
  const segs = String(sentence || "").replace(/[«»"“”.,!?;:()[\]]/g, " ").trim().split(/\s+/).filter(Boolean);
  const missing = [];
  let i = 0;
  while (i < segs.length) {
    let matched = false;
    for (let end = Math.min(segs.length, i + 4); end > i; end--) {
      const span = segs.slice(i, end).join(" ");
      if (isComposedTokenAttested(span) || isKnownLexicalSpan(span)) { i = end; matched = true; break; }
    }
    if (!matched) { missing.push(segs[i]); i++; }
  }
  return missing;
}

// ── Analyse grammaticale d'une phrase française simple ──
const FR_SUBJECT_PRONOUN_RE = /^(je|j'|tu|t'|il|elle|on|nous|vous|ils|elles)\s+/i;
const FR_NP_SUBJECT_RE = /^(?:(le|la|les|un|une|du|de la|des|mon|ma|mes|ton|ta|tes|son|sa|ses|notre|nos|votre|vos|leur|leurs)\s+|(l'|d'))([a-zàâäçéèêëîïôöùûüœ]+(?:\s+[a-zàâäçéèêëîïôöùûüœ]+)?)\s+(?=\S)/i;
const FR_FUT_PERIPH_RE = /^(?:vais|vas|va|allons|allez|vont)\s+(.+)$/i;
const FR_PAST_AVOIR_RE = /^(?:ai|as|a|avons|avez|ont)\s+(.+)$/i;
const FR_PAST_ETRE_RE = /^(?:suis|es|est|sommes|etes|sont|etais|etait|etaient|étais|était|étaient)\s+(.+)$/i;
const FR_FUT_SIMPLE_RE = /^([a-zàâäçéèêëîïôöùûüœ]{2,}?)(?:rai|ras|ra|rons|rez|ront)$/i;
const FR_IMPF_SIMPLE_RE = /^([a-zàâäçéèêëîïôöùûüœ]{2,}?)(?:ais|ait|ions|iez|aient)$/i;
const FR_TIME_LIST = ["tous les jours", "chaque jour", "aujourd'hui", "demain", "hier", "toujours", "jamais", "maintenant"];
const FR_DET_TOKEN_RE = /^(le|la|les|un|une|du|de|des|mon|ma|mes|ton|ta|tes|son|sa|ses|ce|cette|ces|au|aux)$/i;
const FR_OBJ_PRONOUNS = new Set(["le", "la", "les", "l'", "lui", "leur", "me", "m'", "te", "t'", "se", "s'", "nous", "vous", "y", "en"]);
const FR_SKIP_TOKENS = new Set(["ne", "n'", "n'a", "pas", "plus", "se", "s'", "me", "m'", "te", "t'", "lui", "leur", "y", "en", "le", "la", "les", "l'"]);

function lookupFrenchNounPhrase(tokens, maxLen = 2, opts = {}) {
  // On privilégie d'abord le nom simple (évite d'avaler l'auxiliaire ou l'adjectif)
  for (let len = 1; len <= Math.min(maxLen, tokens.length); len++) {
    const piece = tokens.slice(0, len).join(" ");
    const lexicalPiece = stripLeadingArticle(piece);
    const entry = bestSoninkeEntry(lookupTerm(lexicalPiece), "nom|syntagme|lexeme|partie_du_corps|expression|numéral|nombre", { ...opts, directKey: lexicalPiece, strictContent: true });
    if (entry && /nom|syntagme|lexeme|partie_du_corps|expression|numeral|nombre/i.test(entry.categorie || "")) {
      return { entry, length: len, text: piece };
    }
  }
  return null;
}

// Formes françaises irrégulières explicitement reconnues pour retrouver le lemme
// du corpus. Cette table sert uniquement à la recherche : elle ne modifie jamais
// les graphies soninkées ni les statuts lexicaux.
const FRENCH_IRREGULAR_VERB_LEMMAS = Object.freeze({
  mordu: ["mordre"], mordue: ["mordre"], mordus: ["mordre"], mordues: ["mordre"],
  fait: ["faire"], faite: ["faire"], faits: ["faire"], faites: ["faire"],
  pris: ["prendre"], prise: ["prendre"], prises: ["prendre"],
  mis: ["mettre"], mise: ["mettre"], mises: ["mettre"],
  dit: ["dire"], dite: ["dire"], dites: ["dire"],
  vu: ["voir"], vue: ["voir"], vues: ["voir"],
  lu: ["lire"], lue: ["lire"], lues: ["lire"],
  ecrit: ["écrire"], ecrite: ["écrire"], ecrits: ["écrire"], ecrites: ["écrire"],
  ouvert: ["ouvrir"], ouverte: ["ouvrir"], ouverts: ["ouvrir"], ouvertes: ["ouvrir"],
  offert: ["offrir"], offerte: ["offrir"], offerts: ["offrir"], offertes: ["offrir"],
  venu: ["venir"], venue: ["venir"], venus: ["venir"], venues: ["venir"],
  tenu: ["tenir"], tenue: ["tenir"], tenus: ["tenir"], tenues: ["tenir"],
  bu: ["boire"], bue: ["boire"], bus: ["boire"], bues: ["boire"],
  connu: ["connaître"], connue: ["connaître"], connus: ["connaître"], connues: ["connaître"],
  recu: ["recevoir"], recue: ["recevoir"], recus: ["recevoir"], recues: ["recevoir"],
  voulu: ["vouloir"], voulue: ["vouloir"], voulus: ["vouloir"], voulues: ["vouloir"],
  pu: ["pouvoir"], du: ["devoir"], due: ["devoir"], dus: ["devoir"], dues: ["devoir"],
  mort: ["mourir"], morte: ["mourir"], morts: ["mourir"], mortes: ["mourir"],
  ne: ["naître"], nee: ["naître"], nes: ["naître"], nées: ["naître"],
});

function lookupFrenchVerbToken(token) {
  if (!token || FR_SKIP_TOKENS.has(token)) return null;
  const seen = new Set();
  const irregularLemmas = FRENCH_IRREGULAR_VERB_LEMMAS[normalizeWord(token)] || [];
  for (const form of [token, ...candidateWordForms(token), ...irregularLemmas]) {
    const key = normalizeWord(form);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const entry = bestSoninkeEntry(lookupTerm(key), "", { directKey: key, strictContent: true });
    if (entry && /verbe/i.test(entry.categorie || "") && !/verbe_gerondif|nom_d_action/i.test(entry.categorie || "")) {
      return { entry, form: key };
    }
  }
  return null;
}

function hasFrenchVerb(text) {
  return String(text || "").split(/\s+/).some((tok) => !!lookupFrenchVerbToken(tok));
}

// Un complément de lieu n'est accepté que si la partie nommée existe dans le lexique
function hasFrenchNounGuess(text) {
  const tokens = String(text || "").split(/\s+/).filter(Boolean);
  return tokens.some((tok) => {
    const bare = tok.replace(/^(l'|d')/, "");
    return FR_DET_TOKEN_RE.test(tok) || /^(l'|d')/.test(tok) ||
      !!lookupFrenchNounPhrase([bare], 1) ||
      (lookupTerm(bare).exact || []).some((e) => e && !isExcludedForm(e.soninke));
  });
}

// Reconstitue l'infinitif à partir d'une forme fléchie (mangera → manger, parlait → parler)
function stripFrenchInflection(token, regex) {
  const m = String(token || "").match(regex);
  if (!m) return null;
  return lookupFrenchVerbToken(String(token).match(regex)[0]);
}

function stripLeadingArticle(text) {
  return String(text || "")
    .replace(/^(?:le|la|les|un|une|du|de la|des|de)\s+/i, "")
    .replace(/^(?:l'|d')/i, "")
    .trim();
}

function parseFrenchStructure(text) {
  const original = String(text || "").trim().replace(/[?!.…]+$/, "");
  if (!original) return null;
  const g = {
    original,
    subjectPronoun: null,
    subjectEntry: null,
    verbWord: null,
    verbEntry: null,
    objectWord: null,
    objectEntry: null,
    objectPronoun: false,
    adjectiveEntry: null,
    placeWord: null,
    placeEntry: null,
    complementWord: null,
    complementEntry: null,
    timeWord: null,
    timeEntry: null,
    // Phase 2.1 : mot français et définitude ayant servi à choisir chaque
    // entrée, pour détecter les ambiguïtés non départagées avant composition.
    subjectWord: null,
    subjectDefinite: false,
    verbLemmaForm: null,
    objectDefinite: false,
    adjectiveWord: null,
    placeDefinite: false,
    negation: false,
    tense: "imperfective",
    interrogative: /[?]\s*$/.test(String(text).trim()) || /^(?:est-ce que|qu'est-ce que)\b/i.test(normalizeWord(text)),
    copuleMissing: false,
  };

  let work = normalizeWord(original).replace(/^(?:est-ce que|qu'est-ce que)\s+/i, "");

  // Détecter la copule avant l'analyse du sujet : le groupe nominal français
  // peut être absent du lexique et ne doit pas masquer « sont à ... ».
  const rawCopulaTail = work.match(/\b(?:suis|es|est|sommes|etes|sont|etais|etait|etaient)\s+(.+)$/i);
  if (rawCopulaTail && (/^(?:a|au|aux|dans|en|chez|sur|sous|devant|derriere)\s+/i.test(rawCopulaTail[1]) || !hasFrenchVerb(rawCopulaTail[1]))) {
    g.copuleMissing = true;
    return g;
  }

  // 1. Sujet : pronom (courte ou élidée) puis groupe nominal attesté
  const subjM = work.match(FR_SUBJECT_PRONOUN_RE);
  if (subjM) {
    const key = subjM[1].replace(/'/g, "e").toLowerCase();
    g.subjectPronoun = SONINKE_PRONOUNS.find((p) => p.fr.some((f) => f.replace(/'/g, "e") === key)) || null;
    work = work.slice(subjM[0].length).trim();
  } else {
    const npM = work.match(FR_NP_SUBJECT_RE);
    if (npM) {
      const definite = /^(le|la|les|l')/i.test(npM[1] || npM[2] || "");
      const probeTokens = npM[3].trim().split(/\s+/);
      // Nom le plus court d'abord : ne jamais avaler l'auxiliaire (« l'enfant a mangé »)
      for (let len = 1; len <= probeTokens.length; len++) {
        const piece = probeTokens.slice(0, len).join(" ");
        // La regex du groupe nominal conserve parfois l'article (« le chien »).
        // Le retirer avant la recherche permet au sens exact « chien » de primer
        // sur un homonyme plus spécifique comme « chien du fusil ».
        const lexicalPiece = stripLeadingArticle(piece);
        const entry = bestSoninkeEntry(lookupTerm(lexicalPiece), "nom|syntagme|lexeme|partie_du_corps", { definite, directKey: lexicalPiece, strictContent: true });
        if (entry) {
          g.subjectEntry = entry;
          g.subjectWord = lexicalPiece;
          g.subjectDefinite = definite;
          work = work.slice(work.indexOf(piece) + piece.length).trim();
          break;
        }
      }
    }
  }

  // 2. Négation en tête du groupe verbal (« ne/n'/n'a »)
  if (/^(?:ne\s+|n'|n'a\s+)/i.test(work)) {
    g.negation = true;
    work = work.replace(/^(?:ne\s+|n'|n'a\s+)/i, "").trim();
  }
  // Négation en queue (« pas / plus / jamais »)
  {
    const tokens = work.split(/\s+/).filter(Boolean);
    const kept = [];
    for (const t of tokens) {
      if (t === "pas" || t === "plus") { g.negation = true; continue; }
      if (t === "jamais") { g.negation = true; if (!g.timeWord) g.timeWord = "jamais"; continue; }
      kept.push(t);
    }
    work = kept.join(" ");
  }

  // 3. Temps : passé composé / futur périphrastique, puis futur et imparfait simples
  let rest = work;
  const pastAvoir = rest.match(FR_PAST_AVOIR_RE);
  const pastEtre = !pastAvoir && rest.match(FR_PAST_ETRE_RE);
  const futPeriph = !pastAvoir && !pastEtre && rest.match(FR_FUT_PERIPH_RE);
  if (pastAvoir && hasFrenchVerb(pastAvoir[1])) {
    g.tense = "past";
    rest = pastAvoir[1].trim();
  } else if (pastEtre && hasFrenchVerb(pastEtre[1])) {
    g.tense = "past";
    rest = pastEtre[1].trim();
  } else if (pastEtre) {
    g.copuleMissing = true;
  } else if (futPeriph &&
      !/^(?:a|à|au|aux|dans|chez|en|sur|vers|pour|contre|avec|de|du|des|la|le|les|l')(?:\s|$)/i.test(futPeriph[1].trim()) &&
      hasFrenchVerb(futPeriph[1])) {
    // « Je vais manger » est un futur périphrastique, mais « je vais à la prière »
    // emploie « aller » comme verbe principal avec un complément de lieu.
    g.tense = "future";
    rest = futPeriph[1].trim();
  }

  const restTokens = rest.split(/\s+/).filter(Boolean);
  if (g.tense === "imperfective" && restTokens.length) {
    const t0 = restTokens[0];
    if (FR_FUT_SIMPLE_RE.test(t0) && lookupFrenchVerbToken(t0)) {
      g.tense = "future";
    } else if (FR_IMPF_SIMPLE_RE.test(t0) && lookupFrenchVerbToken(t0)) {
      // Imparfait français → inaccompli soninké (déjà la valeur par défaut)
    }
  }

  // 4. Compléments de temps attestés
  {
    const flat = restTokens.join(" ");
    for (const phrase of FR_TIME_LIST) {
      const idx = flat.indexOf(phrase);
      if (idx >= 0) {
        if (!g.timeWord) g.timeWord = phrase;
        restTokens.splice(0, restTokens.length, ...flat.replace(phrase, " ").replace(/\s+/g, " ").trim().split(/\s+/).filter(Boolean));
        break;
      }
    }
    if (g.timeWord) g.timeEntry = bestSoninkeEntry(lookupTerm(g.timeWord), "adverbe|expression|nom", { directKey: g.timeWord, strictContent: true });
  }

  // 5. Complément de lieu final (« au marché », « à la maison », « à l'école ») — y compris en début
  {
    const flat = restTokens.join(" ");
    const placeM = flat.match(/(?:^|\s)(?:au|aux|a la|a l'|a|dans|chez|en|sur)\s+(.+)$/i);
    if (placeM && placeM[1] && hasFrenchNounGuess(placeM[1])) {
      g.placeWord = stripLeadingArticle(placeM[1]);
      g.placeDefinite = /(?:au|aux|a\s+la|a\s+l')/i.test(placeM[0]);
      const found = lookupFrenchNounPhrase(g.placeWord.split(/\s+/), 2, { definite: g.placeDefinite });
      if (found) {
        g.placeEntry = found.entry;
      } else {
        // Les noms présents dans le lexique restent utilisables comme compléments,
        // même si leur catégorie n'est pas encore normalisée.
        const lexicalPlace = bestSoninkeEntry(lookupTerm(g.placeWord), "", { directKey: g.placeWord, strictContent: true });
        if (lexicalPlace && !/verbe_gerondif|nom_d_action/i.test(lexicalPlace.categorie || "")) g.placeEntry = lexicalPlace;
      }
      const beforePlace = placeM.index === 0 ? "" : flat.slice(0, placeM.index).trim();
      restTokens.splice(0, restTokens.length, ...beforePlace.split(/\s+/).filter(Boolean));
    }
  }

  // 6. Verbe principal (premier token verbal attesté du corpus)
  let verbIndex = -1;
  for (let i = 0; i < restTokens.length; i++) {
    const tok = restTokens[i];
    if (FR_SKIP_TOKENS.has(tok)) {
      if (FR_OBJ_PRONOUNS.has(tok)) g.objectPronoun = true;
      continue;
    }
    const found = lookupFrenchVerbToken(tok);
    if (found) {
      verbIndex = i;
      g.verbWord = tok;
      g.verbEntry = found.entry;
      g.verbLemmaForm = found.form;
      break;
    }
  }
  if (verbIndex >= 0) {
    const before = restTokens.slice(0, verbIndex).filter((t) => !FR_SKIP_TOKENS.has(t));
    const after = restTokens.slice(verbIndex + 1);

    // 7. Objet nominal placé avant le verbe (cas rare en français déclaratif)
    if (before.length && !g.objectEntry) {
      const objText = stripLeadingArticle(before.join(" "));
      const found = objText ? lookupFrenchNounPhrase(objText.split(/\s+/), 2) : null;
      if (found) { g.objectWord = found.text; g.objectEntry = found.entry; }
      else if (objText) g.objectWord = objText;
    }

    // 8. Après le verbe : déterminant + nom (+ adjectif) ou complément
    let detCount = 0;
    let definite = false;
    while (detCount < after.length && (FR_DET_TOKEN_RE.test(after[detCount]) || /^(l'|d')/.test(after[detCount]))) {
      if (/^(le|la|les|l')$/i.test(after[detCount]) || /^l'/.test(after[detCount])) definite = true;
      detCount++;
    }
    const afterNoDet = after.slice(detCount);
    g.objectDefinite = definite;
    if (!g.objectEntry && afterNoDet.length && !FR_TIME_LIST.includes(afterNoDet.join(" "))) {
      const found = lookupFrenchNounPhrase(afterNoDet, 2, { definite });
      if (found && !/^(pas|plus|jamais)$/i.test(afterNoDet[0])) {
        g.objectWord = found.text;
        g.objectEntry = found.entry;
        let consumed = detCount + found.length;
        const adjToken = after[consumed] && !FR_SKIP_TOKENS.has(after[consumed]) ? after[consumed] : null;
        if (adjToken) {
          const adjEntry = bestSoninkeEntry(lookupTerm(adjToken), "adjectif|quantitatif|quantificateur|adverbe", { directKey: adjToken, strictContent: true });
          if (adjEntry && /adjectif|quantit|adverbe/i.test(adjEntry.categorie || "")) {
            g.adjectiveEntry = adjEntry;
            g.adjectiveWord = adjToken;
            consumed++;
          }
        }
        const restC = after.slice(consumed).join(" ").trim();
        if (restC) {
          g.complementWord = restC;
          const ce = bestSoninkeEntry(lookupTerm(restC), "adverbe|expression|nom|deictique", { directKey: restC, strictContent: true });
          if (ce) g.complementEntry = ce;
        }
      } else {
        const restC = afterNoDet.join(" ").trim();
        if (restC) {
          g.complementWord = restC;
          const ce = bestSoninkeEntry(lookupTerm(restC), "adverbe|expression|nom|deictique", { directKey: restC, strictContent: true });
          if (ce) g.complementEntry = ce;
        }
      }
    }
  }

  // Annotation explicite du futur lointain par l'utilisateur
  if (/futur lointain|plus tard(?:\s+que|\b)/i.test(original) && g.tense === "future") g.tense = "futureFar";

  return g;
}

// Phase 2.1 — ambiguïtés lexicales non départagées : si le mot français d'un
// slot a pour glose complète identique plusieurs formes soninkées distinctes
// (catégorie du slot), la composition est interdite. Seuls des départages
// fiables lèvent l'ambiguïté : forme définie confirmée par le référent
// (« maro ke »), statut validé contre candidats en attente, ou gérondif
// attesté lorsqu'une forme inaccomplie est requise. Une ambiguïté n'est
// jamais transformée en validation : les correspondances restent séparées.
function ambiguousSlotForms(slotWord, categoryRe, opts = {}) {
  const word = String(slotWord || "").trim();
  if (!word) return [];
  const lk = lookupTerm(word);
  let pool = [...(lk.exact || []), ...(lk.starts || [])].filter((e) => e && !isExcludedForm(e.soninke));
  if (opts.requireVerb) {
    pool = pool.filter((e) => /verbe/i.test(e.categorie || "") && !/verbe_gerondif|nom_d_action/i.test(e.categorie || ""));
  } else if (categoryRe) {
    const catRegex = new RegExp(categoryRe, "i");
    pool = pool.filter((e) => catRegex.test(e.categorie || "") || !String(e.categorie || "").trim());
  }
  const key = normalizeWord(word);
  // Seules les entrées dont la glose complète est exactement le mot du slot
  // (chaque sens, article retiré, vaut le mot) sont indépartageables entre
  // elles : « poisson » recouvre cinq formes validées de glose identique.
  // Une glose multi-sens (« sortir, partir ») distingue les entrées et relève
  // du choix scoré du parseur, comme pour les constructions attestées.
  // Un sens à article défini (« le lait ») n'est candidat que pour un slot
  // défini (« du lait » ne se départage pas par la forme définie).
  let candidates = pool.filter((e) => {
    const senses = String(e.francais || "").split(/[;/,]/).map((s) => normalizeWord(s)).filter(Boolean);
    return senses.length > 0 && senses.every((sense) => {
      const definiteSense = /^(?:le|la|les)\s/.test(sense) || sense.startsWith("l'");
      if (definiteSense && !opts.definite) return false;
      return sense.replace(/^(?:le|la|les|un|une|l'|du|des|de la|de l')\s*/, "") === key;
    });
  });
  if (!candidates.length) return [];
  if (opts.definite) {
    const definiteForms = candidates.filter((e) => /\s+ke$/i.test(String(e.soninke || "").trim()) && /referent/i.test(String(e.statut || "")));
    if (definiteForms.length) candidates = definiteForms;
  }
  const validated = candidates.filter((e) => !isEntryPending(e));
  if (validated.length) candidates = validated;
  if (opts.needsGerund) {
    const withGerund = candidates.filter((e) => imperfectiveEntryOf(String(e.soninke || "").trim()));
    if (withGerund.length) candidates = withGerund;
  }
  const forms = [...new Map(candidates.map((e) => [normalizeLexicalKey(e.soninke), String(e.soninke).trim()])).values()];
  return forms.length > 1 ? forms : [];
}

function findAmbiguousCompositionSlots(g, needsImperfective) {
  const slots = [];
  const check = (slot, word, categoryRe, opts) => {
    const forms = ambiguousSlotForms(word, categoryRe, opts);
    if (forms.length > 1) slots.push({ slot, word: String(word), forms });
  };
  if (g.subjectEntry && g.subjectWord) check("sujet", g.subjectWord, "nom|syntagme|lexeme|partie_du_corps", { definite: g.subjectDefinite });
  if (g.verbEntry) check("verbe", g.verbLemmaForm || g.verbWord, "", { requireVerb: true, needsGerund: needsImperfective });
  if (g.objectEntry && g.objectWord) check("objet", stripLeadingArticle(g.objectWord), "nom|syntagme|lexeme|partie_du_corps|expression|numéral|nombre", { definite: g.objectDefinite });
  if (g.adjectiveEntry && g.adjectiveWord) check("adjectif", g.adjectiveWord, "adjectif|quantitatif|quantificateur|adverbe", {});
  if (g.placeEntry && g.placeWord) check("lieu", g.placeWord, "nom|syntagme|lexeme|partie_du_corps|expression|numéral|nombre", { definite: g.placeDefinite });
  if (g.complementEntry && g.complementWord) check("complément", g.complementWord, "adverbe|expression|nom|deictique", {});
  if (g.timeEntry && g.timeWord) check("temps", g.timeWord, "adverbe|expression|nom", {});
  return slots;
}

// ── Composition de la phrase soninké selon les règles du référent ──
function composeSoninkeTranslation(g) {
  if (!g || !g.verbEntry) return null;
  if (!g.subjectPronoun && !g.subjectEntry) return null;
  if (g.copuleMissing) return null;

  const verbBare = String(g.verbEntry.soninke || "").trim();
  if (!verbBare) return null;
  const verbImpf = imperfectiveFormOf(verbBare);
  const gerundEntry = imperfectiveEntryOf(verbBare);
  const transitive = !!(g.objectEntry || g.objectWord || g.objectPronoun);
  const notes = [];

  let aux = "";
  let verbForm = verbBare;
  let useLongPronoun = false;
  let ruleKey = g.tense;

  if (g.negation) {
    if (g.tense === "past") ruleKey = "pastNeg";
    else if (g.tense === "future" || g.tense === "futureFar") ruleKey = "futureNearNeg";
    else ruleKey = "imperfectiveNeg";
  }

  switch (ruleKey) {
    case "past":
      if (transitive) {
        // Attesté : « Anké n'di maro n'yiga » (1s/2s/1p/2p) et « A da i doronmun biyi » (3s/3p)
        const p = g.subjectPronoun;
        if (!g.subjectEntry && p && (p.person === "1s" || p.person === "2s" || p.person === "1p" || p.person === "2p")) {
          aux = "n'di";
          useLongPronoun = true;
        } else {
          aux = "da";
        }
        verbForm = combineNasalParticle(verbBare);
      } else {
        // Attesté : « N daga » (1re personne) et « Aké n'daga » (autres personnes)
        const p = g.subjectPronoun;
        if (!(p && p.person === "1s")) {
          verbForm = combineNasalParticle(verbBare);
          useLongPronoun = !g.subjectEntry;
        }
      }
      break;
    case "future":
      aux = SONINKE_TENSE_RULES.future.aux;
      break;
    case "futureFar":
      aux = SONINKE_TENSE_RULES.futureFar.aux;
      break;
    case "pastNeg":
      aux = SONINKE_TENSE_RULES.pastNeg.aux;
      break;
    case "imperfectiveNeg":
      aux = SONINKE_TENSE_RULES.imperfectiveNeg.aux;
      verbForm = verbImpf;
      break;
    case "futureNearNeg":
      aux = SONINKE_TENSE_RULES.futureNearNeg.aux;
      verbForm = verbImpf;
      break;
    default:
      aux = SONINKE_TENSE_RULES.imperfective.aux;
      verbForm = verbImpf;
      break;
  }

  const needsImperfective = ruleKey === "imperfective" || ruleKey === "imperfectiveNeg" || ruleKey === "futureNearNeg";
  const ambiguousSlots = findAmbiguousCompositionSlots(g, needsImperfective);
  for (const item of ambiguousSlots) {
    notes.push(`Ambiguïté non départagée pour « ${item.word} » (${item.slot}) : plusieurs formes soninkées correspondent au même sens (« ${item.forms.join(" », « ")} ») ; aucune n'est choisie automatiquement.`);
  }
  const primaryRuleId = ruleKey === "past"
    ? (transitive ? "past-object" : "past-intransitive")
    : GRAMMAR_GENERATION_RULES[ruleKey] || "ongoing-variants";
  const slotEntryIds = [g.subjectEntry, g.verbEntry, g.objectEntry, g.adjectiveEntry, g.placeEntry, g.complementEntry, g.timeEntry]
    .filter(Boolean).map((entry) => String(entry.id || "")).filter(Boolean);
  if (needsImperfective && gerundEntry?.id) slotEntryIds.push(String(gerundEntry.id));
  if (needsImperfective && !gerundEntry) {
    return {
      sentence: null,
      impossible: true,
      ruleKey,
      ruleIds: [...new Set([primaryRuleId, "imperfective-form"].filter(Boolean))],
      entryIds: [...new Set(slotEntryIds)],
      notes: [`La forme inaccomplie de « ${verbBare} » n'est pas attestée dans le lexique ; aucune flexion n'est fabriquée.`],
    };
  }

  const subject = g.subjectEntry
    ? String(g.subjectEntry.soninke).trim()
    : (useLongPronoun ? (g.subjectPronoun.longAccent || g.subjectPronoun.long) : g.subjectPronoun.short);

  // Ordre typologique : Sujet + Auxiliaire/Marqueur + Objet (+ Adjectif) + Verbe + Compléments
  const parts = [subject];
  if (aux) parts.push(aux);
  if (g.objectEntry) {
    parts.push(String(g.objectEntry.soninke).trim());
    if (g.adjectiveEntry) parts.push(String(g.adjectiveEntry.soninke).trim());
  } else if (g.objectWord) {
    notes.push(`Pour compléter cette phrase avec précision, il faudrait ajouter le mot « ${g.objectWord} » au lexique.`);
  } else if (g.objectPronoun) {
    notes.push(`Pour compléter cette phrase avec précision, il faudrait préciser le pronom objet soninké dans le lexique.`);
  }
  parts.push(verbForm);
  if (g.placeEntry) parts.push(String(g.placeEntry.soninke).trim());
  else if (g.placeWord) notes.push(`Pour compléter cette phrase avec précision, il faudrait ajouter le mot « ${g.placeWord} » au lexique.`);
  if (g.complementEntry) parts.push(String(g.complementEntry.soninke).trim());
  else if (g.complementWord) notes.push(`Pour compléter cette phrase avec précision, il faudrait ajouter le mot « ${g.complementWord} » au lexique.`);
  if (g.timeEntry) parts.push(String(g.timeEntry.soninke).trim());
  else if (g.timeWord) notes.push(`Pour compléter cette phrase avec précision, il faudrait ajouter le mot « ${g.timeWord} » au lexique.`);
  if (g.interrogative) parts.push("ba");

  const unresolvedRequiredSlot = Boolean(
    (g.objectWord && !g.objectEntry) || g.objectPronoun ||
    (g.placeWord && !g.placeEntry) ||
    (g.complementWord && !g.complementEntry) ||
    (g.timeWord && !g.timeEntry)
  );
  const particleUnconfirmed = /^(n'|m'|l'|ŋ')/.test(verbForm) && /^[npl]/i.test(verbBare);
  const sentence = capitalizeFirst(parts.filter(Boolean).join(" ").replace(/\s+/g, " "));
  const missing = unattestedTokensOf(sentence);
  const reviewForms = [...new Set(parts.flatMap((part) => state.entries
    .filter((e) => normalizeWord(e.soninke) === normalizeWord(part) &&
      /a_verifier|externe|candidat|unreviewed/i.test(String(e.statut || "")))
    .map((e) => String(e.soninke).trim() + "||" + String(e.statut || "à vérifier"))))];
  for (const item of reviewForms) {
    const [form, status] = item.split("||");
    notes.push(`La forme « ${form} » est présente dans le lexique (statut : ${status}) ; la phrase est indicative et cette forme doit encore être vérifiée.`);
  }
  if (missing.length) {
    notes.push(...missing.map((m) => `Forme à faire valider par le référent : « ${m} ».`));
  }
  let structure;
  if (ruleKey === "past") {
    structure = transitive
      ? `Sujet + « ${aux} » + Objet + n' + Verbe — accompli (passé), attesté : « Anké n'di maro n'yiga »`
      : (aux ? `Sujet + « ${aux} » + Verbe + complément — accompli` : `Sujet + Verbe + complément — accompli, attesté : « N daga » / « Aké n'daga sakha lenki »`);
  } else {
    structure = `Sujet + « ${aux} » + ${transitive ? "Objet + " : ""}Verbe${g.interrogative ? " + ba" : ""} — ${(SONINKE_TENSE_RULES[ruleKey] || SONINKE_TENSE_RULES.imperfective).label}`;
  }
  const ruleIds = [primaryRuleId];
  if (/^(n'|m'|l'|ŋ')/.test(verbForm) || aux === "n'di") ruleIds.push("subject-particles");
  const ruleAllowed = grammarRuleAllowsGeneration(primaryRuleId);
  if (!ruleAllowed) notes.push(`La règle grammaticale ${primaryRuleId} n'est pas validée pour autoriser une génération fiable.`);
  if (particleUnconfirmed) notes.push("La particule devant une initiale n/p/l n'est pas confirmée dans la source grammaticale.");
  const eligible = ruleAllowed && !missing.length && !unresolvedRequiredSlot && !particleUnconfirmed && !ambiguousSlots.length;
  return { sentence, ruleKey, notes, structure, entryIds: [...new Set(slotEntryIds)], ruleIds: [...new Set(ruleIds)], missingTokens: missing, reviewForms, eligible, unresolvedRequiredSlot, particleUnconfirmed, ambiguousSlots };
}

// ── Segments audio disponibles dans une phrase (notification d'écoute partielle) ──
const SONINKE_GRAMMAR_MARKERS_RE = /\b(wa|n'di|da|di|ma|maxa|nta|n'ti rini|n'taxa rini|yi rini|rini|fayi|do)\b/i;

function extractSoninkeSentenceFromResponse(text) {
  const forms = [];
  for (const m of String(text || "").matchAll(/\{\{pair:([^|}]+)\|/g)) forms.push(m[1]);
  const found = forms.find((v) => SONINKE_GRAMMAR_MARKERS_RE.test(String(v)) && String(v).trim().split(/\s+/).length >= 3);
  return found ? String(found).trim() : "";
}

function sentencePresenceNote(sentence) {
  const s = String(sentence || "").trim();
  if (!s) return "";
  const segs = extractAvailableAudioSegments(s);
  if (!segs.length) return "";
  return `Audio de référence disponible pour : ${segs.map((x) => x.text).join(" · ")}.`;
}

// ── Réponse pédagogique : phrase composée + explication grammaticale ──

// Composition de secours : assemble les correspondances lexicales disponibles,
// même si la phrase complète n'existe pas dans le corpus.
function composeLexicalPhraseFallback(sourceText) {
  const original = String(sourceText || "").trim().replace(/[?!.…]+$/, "");
  if (!original) return null;

  const normalized = normalizeWord(original).replace(/[’‘]/g, "'");
  const tokens = normalized
    .replace(/\b([ldjnmtsquc])'/gi, "$1 ")
    .replace(/[^\p{L}\p{M}' -]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length < 2) return null;

  // Ces mots français sont des déterminants/liaisons sans équivalent lexical
  // confirmé. On les omet seulement si aucune expression multi-mots ne les absorbe.
  const ignored = new Set([
    "le","la","les","un","une","des","du","de","d","l","au","aux","a","dans","sur","chez",
    "et","ou","mais","que","qui","quoi","est-ce","ce","cette","ces","mon","ma","mes","ton","ta",
    "tes","son","sa","ses","notre","nos","votre","vos","leur","leurs","ne","pas","plus","jamais",
    "me","te","se","nous","vous","il","elle","ils","elles","on","je","j","tu"
  ]);
  const mapped = [];
  const missingFrench = [];
  const lexicalKey = (value) => normalizeWord(value).replace(/['-]/g, " ").replace(/\s+/g, " ").trim();

  for (let i = 0; i < tokens.length;) {
    let match = null;

    // Chercher d'abord les expressions françaises complètes du livret, du plus
    // long au plus court, pour conserver le sens avant de traiter les mots isolés.
    for (let end = Math.min(tokens.length, i + 6); end > i; end--) {
      const span = tokens.slice(i, end).join(" ");
      const spanKey = lexicalKey(span);
      const phraseMatches = lookupPhrasebook(span)
        .filter((p) => lexicalKey(p.fr) === spanKey && !isExcludedForm(p.snk));
      if (phraseMatches.length) {
        const distinctForms = new Set(phraseMatches.map((p) => normalizeLexicalKey(p.snk)));
        const ambiguous = distinctForms.size > 1;
        match = {
          candidates: phraseMatches.map((phrase) => ({
            snk: phrase.snk, fr: span, role: "expression", token: span, phrase, ambiguous
          }))
        };
        i = end;
        break;
      }
      const lk = lookupTerm(span);
      const exactEntries = (lk.exact || []).filter((entry) =>
        entry && !isExcludedForm(entry.soninke) && lexicalKey(entry.francais) === spanKey
      );
      if (exactEntries.length) {
        const distinctForms = new Set(exactEntries.map((entry) => normalizeLexicalKey(entry.soninke)));
        const ambiguous = distinctForms.size > 1;
        match = {
          candidates: exactEntries.map((entry) => ({
            snk: String(entry.soninke).trim(), fr: span,
            role: /verbe/i.test(entry.categorie || "") ? "verb" : "noun",
            token: span, entry, ambiguous
          }))
        };
        i = end;
        break;
      }
    }
    if (match) {
      if (match.candidates) mapped.push(...match.candidates);
      else mapped.push(match);
      continue;
    }

    const token = tokens[i];
    const pronoun = SONINKE_PRONOUNS.find((p) => p.fr.some((f) => normalizeWord(f).replace(/'/g, "") === token.replace(/'/g, "")));
    if (pronoun) {
      mapped.push({ snk: pronoun.short, fr: token, role: "subject", token });
      i++;
      continue;
    }

    if (ignored.has(token)) {
      i++;
      continue;
    }

    const lk = lookupTerm(token);
    const exactEntries = (lk.exact || []).filter((entry) =>
      entry && !isExcludedForm(entry.soninke)
    );
    const pool = exactEntries.length ? exactEntries : (lk.starts || [])
      .filter((entry) => entry && !isExcludedForm(entry.soninke))
      .sort((a, b) => scoreCorpusEntry(b, token) - scoreCorpusEntry(a, token))
      .slice(0, 1);
    if (pool.length) {
      const distinctForms = new Set(pool.map((entry) => normalizeLexicalKey(entry.soninke)));
      const ambiguous = distinctForms.size > 1;
      for (const entry of pool) {
        mapped.push({
          snk: String(entry.soninke).trim(),
          fr: token,
          role: /verbe/i.test(entry.categorie || "") ? "verb"
            : /nom|syntagme|personne|pronom/i.test(entry.categorie || "") ? "noun"
              : /adjectif|adverbe|deictique|expression/i.test(entry.categorie || "") ? "complement" : "other",
          entry, token, ambiguous
        });
      }
    } else {
      missingFrench.push(token);
    }
    i++;
  }

  if (!mapped.length) return null;

  // Garder l'ordre d'origine et les répétitions. Une déduplication ou un tri
  // sujet/nom/verbe détruirait la structure de la phrase source.
  const hasAmbiguousAlternatives = mapped.some((item) => item.ambiguous);
  // Diagnostic interne uniquement (Phase 2) : aucune phrase assemblée n'est
  // construite ni exposée, même à titre de brouillon. Les correspondances
  // sont conservées séparément pour expliquer les données manquantes.
  return {
    sentence: "",
    diagnosticOnly: true,
    mapped,
    missingFrench: [...new Set(missingFrench)],
    note: hasAmbiguousAlternatives
      ? "Plusieurs correspondances concurrentes ont été trouvées; aucune phrase n'est composée."
      : "Correspondances lexicales retrouvées séparément ; aucune phrase soninkée n'est assemblée à partir de ces correspondances."
  };
}

function fallbackComposedPhrase(sourceText, extraNote = "") {
  const result = composeLexicalPhraseFallback(sourceText);
  const entryIds = [];
  const sourceIds = [];
  if (result?.mapped) {
    for (const item of result.mapped) {
      if (item.entry?.id) entryIds.push(String(item.entry.id));
      const pid = item.phrase ? phrasebookTraceId(item.phrase) : null;
      if (pid) sourceIds.push(pid);
    }
  }
  setLinguisticTrace({
    status: LINGUISTIC_STATUSES.UNAVAILABLE,
    entryIds,
    sourceIds,
    missing: result?.missingFrench || [],
    notes: extraNote ? [extraNote] : [],
  });
  let out = UNAVAILABLE_SENTENCE_MESSAGE + "\n\n";
  if (extraNote) out += "*" + extraNote + "*\n\n";
  if (result?.mapped?.length) {
    out += "**Correspondances lexicales trouvées**\n";
    out += "*Ces correspondances sont présentées séparément : elles ne constituent pas une phrase soninkée composée.*\n\n";
    for (const item of result.mapped.slice(0, currentLevel().maxEntries)) {
      const status = item.entry && isEntryPending(item.entry) ? " · sens à confirmer" : "";
      const phraseStatus = item.phrase && isPhrasebookPending(item.phrase) ? " · sens à confirmer" : "";
      const ambiguityStatus = item.ambiguous ? " · plusieurs formulations possibles" : "";
      out += "- Français : « " + (item.fr || item.token || "") + " » → Soninké : « " + item.snk + " »" + status + phraseStatus + ambiguityStatus + "\n";
    }
    out += "\n";
  }
  if (result?.missingFrench?.length) {
    out += "**Éléments sans correspondance lexicale** : " + [...new Set(result.missingFrench)].join(", ") + ". Je préfère ne pas deviner.\n\n";
  }
  out += levelNote();
  return out;
}

function grammarAnswer(sourceText) {
  // Une phrase complète exacte prime sur toute composition, mais toutes les
  // relations exactes doivent rester visibles : ne pas choisir la première ligne.
  const normSrc = normalizeWord(sourceText).replace(/[?.!…]+$/, "").trim();
  const normPhrase = (value) => normalizeWord(value || "").replace(/[?.!…]+$/, "").trim();

  // Paires exactes confirmées explicitement par le référent le 26-12-2026.
  // Ne pas généraliser ces validations à d'autres phrases ou structures.
  const referentConfirmed = [
    { fr: "travail demain", snk: "Kumbene n goli", meaning: "Travail demain !" },
    { fr: "je viendrais travailler demain", snk: "N yi rini goli kumbene", meaning: "Je viendrais travailler demain." }
  ].find((item) => normPhrase(item.fr) === normSrc);
  if (referentConfirmed) {
    setLinguisticTrace({
      status: LINGUISTIC_STATUSES.VALIDATED,
      sentence: referentConfirmed.snk,
      sourceIds: ["referent-confirmed-2026-12-26"],
    });
    let out = "**Formulation confirmée par le référent**\n";
    out += soninkeBlock(referentConfirmed.snk, referentConfirmed.meaning, "phrase");
    out += "*Le sens de cette formulation précise a été confirmé par le référent linguistique.*\n\n";
    out += levelNote();
    return out;
  }

  // La virgule après l’adverbe ne doit pas contourner le garde-fou de cette phrase.
  const temporalGuardPhrase = normSrc.replace(/^demain,\s+/, "demain ");
  // « Demain je travaille » ne doit pas être confondu avec les deux paires confirmées.
  if (temporalGuardPhrase === "demain je travaille") {
    setLinguisticTrace({ status: LINGUISTIC_STATUSES.UNAVAILABLE, entryIds: [], ruleIds: [], missing: ["demain je travaille"] });
    return "**Aucune équivalence complète confirmée pour cette phrase**\n\n" +
      "Le référent a confirmé « Kumbene n goli » au sens de « Travail demain ! » et « N yi rini goli kumbene » au sens de « Je viendrais travailler demain ». " +
      "Ces deux formulations ne sont pas interchangeables. Je ne présente donc pas l'une d'elles comme traduction de « Demain je travaille ».\n\n" +
      UNAVAILABLE_SENTENCE_MESSAGE + "\n\n" +
      levelNote();
  }
  const sampleHits = normSrc ? state.samples.filter((sample) =>
    normPhrase(sample.french) === normSrc && !isExcludedForm(sample.soninke)
  ) : [];
  const phraseHits = normSrc ? PHRASEBOOK.filter((phrase) =>
    normPhrase(phrase.fr) === normSrc && !isExcludedForm(phrase.snk)
  ) : [];

  if (sampleHits.length || phraseHits.length) {
    let out = "";
    if (sampleHits.length) {
      out += "**Phrase attestée dans le corpus — correspondances exactes et statuts de validation**\n";
      const seenSamples = new Set();
      for (const sample of sampleHits) {
        const pending = isSamplePending(sample);
        const key = [normalizeLexicalKey(sample.soninke), normPhrase(sample.french), pending ? "pending" : "confirmed"].join("|");
        if (seenSamples.has(key)) continue;
        seenSamples.add(key);
        const label = pending
          ? sample.french + " · validation linguistique à confirmer (statut candidat)"
          : sample.french;
        out += soninkeBlock(sample.soninke, label, "phrase");
        out += pending
          ? "*Cet exemple est conservé comme candidat; sa validation linguistique reste à confirmer.*\n"
          : "*Phrase enregistrée dans le corpus; sa validation linguistique reste distincte de celle de la prononciation des audios.*\n";
      }
      out += "\n";
    }

    if (phraseHits.length) {
      out += "**Correspondances exactes du répertoire local**\n";
      const seenPhrases = new Set();
      for (const phrase of phraseHits) {
        const pending = isPhrasebookPending(phrase);
        const key = [normalizeLexicalKey(phrase.snk), normPhrase(phrase.fr), pending ? "pending" : "confirmed"].join("|");
        if (seenPhrases.has(key)) continue;
        seenPhrases.add(key);
        const label = pending
          ? phrase.fr + " · correspondance à vérifier avec le référent"
          : phrase.fr;
        out += soninkeBlock(phrase.snk, label, "phrase");
        out += pending
          ? "*Cette correspondance reste candidate et n'est pas présentée comme une traduction confirmée.*\n"
          : "*Entrée du répertoire local; cela ne constitue pas à elle seule une validation grammaticale indépendante.*\n";
      }
      out += "\n";
    }
    const confirmedHitSentences = [
      ...sampleHits.filter((sample) => !isSamplePending(sample)).map((sample) => sample.soninke),
      ...phraseHits.filter((phrase) => !isPhrasebookPending(phrase)).map((phrase) => phrase.snk),
    ].filter(Boolean);
    const hitSourceIds = [
      ...sampleHits.map((sample) => sample.id).filter(Boolean),
      ...phraseHits.map((phrase) => phrasebookTraceId(phrase)).filter(Boolean),
    ].map(String);
    setLinguisticTrace({
      status: confirmedHitSentences.length ? LINGUISTIC_STATUSES.VALIDATED : LINGUISTIC_STATUSES.UNAVAILABLE,
      sentence: confirmedHitSentences[0] || null,
      entryIds: hitSourceIds,
      sourceIds: hitSourceIds,
    });
    out += confirmedHitSentences.length
      ? linguisticStatusLine(LINGUISTIC_STATUSES.VALIDATED)
      : "*Statut : INDISPONIBLE — correspondance candidate ; sens à confirmer avant toute présentation comme traduction validée.*\n\n";
    out += levelNote();
    return out;
  }

  const parsed = parseFrenchStructure(sourceText);
  if (!parsed) return fallbackComposedPhrase(sourceText);

  if (parsed.copuleMissing) {
    return fallbackComposedPhrase(sourceText, "La structure française avec « être » n'a pas de copule soninkée confirmée dans ce contexte.");
  }

  if (!parsed.verbWord && !parsed.objectWord && !parsed.subjectPronoun && !parsed.subjectEntry) return null;
  if (!parsed.verbWord && !parsed.objectWord) return null;

  const composed = composeSoninkeTranslation(parsed);

  if (!parsed.verbEntry) {
    const fallback = fallbackComposedPhrase(sourceText, "Le verbe principal n'a pas été identifié comme entrée verbale exacte ; les correspondances lexicales sont présentées séparément, sans phrase composée.");
    if (fallback) return fallback;
    const guess = parsed.verbWord || "";
    let out = guess
      ? `Le verbe « ${guess} » n'est pas attesté comme verbe dans le corpus soninké : je ne l'invente pas.\n\n` +
        `Pour compléter cette phrase avec précision, il faudrait ajouter le mot « ${guess} » au lexique.\n\n`
      : `Cette structure ne peut pas être composée uniquement avec les formes attestées du corpus.\n\n`;
    const near = guess ? findSimilarEntries(guess, 4).filter((e) => /verbe/i.test(e.categorie || "")) : [];
    if (near.length) {
      out += `**Verbes attestés proches**\n`;
      for (const e of near) out += formatEntryBullet(e);
    }
    out += levelNote();
    return out;
  }

  if (!composed || !composed.sentence) {
    const fallback = fallbackComposedPhrase(sourceText, "La composition grammaticale stricte n'a pas abouti ; les correspondances lexicales sont présentées séparément, sans phrase composée.");
    if (fallback) return fallback;
    if (composed && composed.notes && composed.notes.length) {
      let out = `La phrase ne peut pas être composée fidèlement uniquement avec des formes attestées.\n\n`;
      for (const n of composed.notes) out += `- ${n}\n`;
      out += `\n**Phrases attestées de structure proche**\n`;
      for (const s of state.samples.slice(0, 2)) out += soninkeBlock(s.soninke, s.french, "phrase");
      out += levelNote();
      return out;
    }
    return null;
  }

  if (composed.eligible === false) {
    return fallbackComposedPhrase(sourceText, (composed.notes || []).join(" ") || "La construction n'est pas justifiée par les règles et formes attestées disponibles.");
  }
  setLinguisticTrace({
    status: LINGUISTIC_STATUSES.PROPOSED,
    sentence: composed.sentence,
    entryIds: composed.entryIds || [],
    ruleIds: composed.ruleIds || [],
    notes: composed.notes || [],
  });
  const audioNote = sentencePresenceNote(composed.sentence);
  let out = `**Phrase soninké composée à partir du lexique**\n`;
  out += soninkeBlock(composed.sentence, parsed.original, "phrase");
  out += `*Structure : ${composed.structure}. Phrase complète non attestée : composition automatique à confirmer par le référent.*\n\n`;
  out += linguisticStatusLine(LINGUISTIC_STATUSES.PROPOSED);
  if (audioNote) out += `*${audioNote}*\n\n`;
  if (composed.notes && composed.notes.length) {
    out += `**Pour une phrase 100 % complète**\n`;
    for (const n of composed.notes) out += `- ${n}\n`;
    out += `\n`;
  }
  out += `**Pour pratiquer**\n`;
  out += `- changez le sujet (${SONINKE_PRONOUNS.map((p) => p.short).join(" / ")}) avec les pronoms attestés ;\n`;
  out += `- demandez « corrige ma phrase » pour vérifier votre propre formulation.\n\n`;
  out += levelNote();
  return out;
}

// ── Détection d'une demande de composition de phrase ──
function sentenceToCompose(message) {
  const trimmed = String(message || "").trim();
  if (!trimmed) return "";
  const { targetPhrase, words } = extractTargetPhraseAndWords(trimmed);
  const isTranslationAsk = /en\s+sonink[ée]|en\s+fran[çc]ais|tradui|comment\s+dit|comment\s+dire/i.test(trimmed);
  if (isTranslationAsk && targetPhrase && targetPhrase.split(/\s+/).length >= 2) return targetPhrase;
  if (words.length < 2) return "";
  if (isTranslationAsk && targetPhrase) return targetPhrase;
  const looksFrenchSentence = FR_SUBJECT_PRONOUN_RE.test(trimmed)
    || /^(?:est-ce que|qu'est-ce que)\s+\S+\s+\S+/i.test(trimmed)
    || /^(?:le|la|l'|un|une|mon|ma|ton|ta|son|sa|notre|votre|leur)\s*\S+\s+\S+/i.test(trimmed);
  if (looksFrenchSentence && !/\b(tradui|signifie|veut\s+dire)\b/i.test(trimmed)) return trimmed.replace(/[?.!]+$/, "");
  return "";
}

function findMatchingSamples(terms) {
  const norms = terms.flatMap(candidateWordForms).filter((t) => t.length >= 2);
  if (!norms.length) return [];
  return state.samples.filter((s) => {
    const snk = normalizeWord(s.soninke);
    const fr = normalizeWord(s.french);
    return norms.some((n) => snk.split(/[\s']+/).includes(n) || fr.split(/[\s'.,!?()]+/).includes(n));
  });
}

function findSimilarEntries(term, limit = 5) {
  const n = normalizeWord(term);
  const ortho = normalizeSoninkeOrtho(term);
  if (!n) return [];
  const scored = [];
  for (const e of state.entries) {
    const tokens = [
      ...normalizeWord(e.soninke).split(/\s+/),
      normalizeSoninkeOrtho(e.soninke),
      ...normalizeWord(e.francais).split(/[\s,;/()]+/),
      ...String(e.variantes || "").split(/[;,|]/).map(normalizeWord),
    ].filter((w) => w.length > 1);
    let best = Infinity;
    for (const w of tokens) {
      const d = Math.min(levenshtein(n, w), ortho ? levenshtein(ortho, normalizeSoninkeOrtho(w)) : Infinity);
      if (d < best) best = d;
      if (best === 0) break;
    }
    const threshold = n.length <= 4 ? 1 : n.length <= 8 ? 2 : 3;
    if (best > 0 && best <= threshold) scored.push({ e, d: best });
  }
  scored.sort((a, b) => a.d - b.d || String(a.e.soninke).localeCompare(String(b.e.soninke)));
  return scored.slice(0, limit).map((s) => s.e);
}

function formatEntryBullet(e, includeExample = false) {
  if (!e || isExcludedForm(e.soninke)) return "";
  const parts = [e.francais];
  if (e.categorie) parts.push(`(${e.categorie})`);
  const meaningNeedsReview = isEntryPending(e) || /a_verifier|candidat|candidate|unverified|non validé|à vérifier/i.test(e.definitionStatut || "");
  if (meaningNeedsReview) parts.push("sens à confirmer");
  let out = soninkeBlock(e.soninke, parts.filter(Boolean).join(" · "));
  if (e.variantes) out += `Variantes : ${e.variantes}\n\n`;
  if (e.definition) {
    const garde = /a_clarifier|redigee_a_valider|a_verifier|candidat|candidate|unverified|non validé/i.test(e.definitionStatut || "") ? " (sens à confirmer)" : "";
    out += `Définition : ${e.definition}${garde}\n\n`;
  }

  // Formes dérivées enregistrées dans audio/snk-*.wav
  const related = state.relatedAudioByStem.get(normalizeAudioKey(e.soninke));
  if (related && related.length && !findAudioInfo(e.soninke)) {
    out += soninkeBlock(related[0].text, "Forme enregistrée avec la voix de référence", "expression");
  }
  return out;
}

function formatPhrasebookBullet(p) {
  if (!p || isExcludedForm(p.snk)) return "";
  const details = [];
  if (p.alt.length) details.push(`variantes : ${p.alt.join(", ")}`);
  if (isPhrasebookPending(p)) details.push("sens à confirmer");
  const fr = p.fr + (details.length ? ` · ${details.join(" · ")}` : "");
  let out = soninkeBlock(p.snk, fr, "expression");
  // Les notes de provenance restent dans les données internes, pas dans les réponses publiques.
  return out;
}

const STOP_WORDS = new Set([
  "le", "la", "les", "un", "une", "des", "de", "du", "d", "l", "en", "au", "aux", "et", "ou",
  "est", "es", "suis", "sont", "a", "à", "pour", "dans", "sur", "avec", "sans", "par", "plus",
  "ce", "cet", "cette", "ces", "que", "qu", "qui", "quoi", "quel", "quelle", "quels", "quelles",
  "comment", "combien", "pourquoi", "quand", "ou", "peux", "peut", "pouvez", "veux", "veut", "voulez",
  "sais", "sait", "dire", "dit", "on", "traduire", "traduis", "traduit", "traduction", "signifie",
  "signification", "apprendre", "apprends", "expliquer", "explique", "donne", "donner", "cherche",
  "chercher", "trouve", "trouver", "mot", "mots", "phrase", "expression", "soninke", "soninké",
  "francais", "français", "francaise", "française", "langue", "svp", "stp", "il", "te", "vous", "plait", "plaît",
  "me", "moi", "se", "ne", "pas", "y", "c", "ça", "ca", "fait"
]);

function extractTargetPhraseAndWords(message) {
  const cleanMsg = String(message || "").trim();

  // 1. Modèles explicites de questions de traduction / sens
  const explicitPatterns = [
    /comment\s+dit(?:-on)?\s+[«"“]?(.+?)[»"”]?\s+en\s+(?:sonink[ée]|fran[çc]ais)\s*[?!.]*$/i,
    /comment\s+dire\s+[«"“]?(.+?)[»"”]?\s+en\s+(?:sonink[ée]|fran[çc]ais)\s*[?!.]*$/i,
    /(?:traduis(?:-moi)?|traduire|traduit|traduction\s+de)\s*:?\s*[«"“]?(.+?)[»"”]?\s+en\s+(?:sonink[ée]|fran[çc]ais)\s*[?!.]*$/i,
    /(?:traduis(?:-moi)?|traduire|traduit|traduction\s+de)\s*:?\s*[«"“]?(.+?)[»"”]?\s*[?!.]*$/i,
    /(?:comment\s+dit(?:-on)?|comment\s+dire|comment\s+on\s+dit)\s+[«"“]?(.+?)[»"”]?\s*[?!.]*$/i,
    /(?:que\s+veut\s+dire|que\s+signifie|ça\s+veut\s+dire\s+quoi|veut\s+dire|signification\s+de)\s+[«"“]?(.+?)[»"”]?\s*[?!.]*$/i,
  ];

  let targetPhrase = "";
  for (const pat of explicitPatterns) {
    const m = cleanMsg.match(pat);
    if (m && m[1]) {
      targetPhrase = m[1].replace(/[»"”?.!]+$/, "").trim();
      if (targetPhrase) break;
    }
  }

  // 2. Termes entre guillemets si présents
  if (!targetPhrase) {
    const quoted = cleanMsg.match(/[«"“](.+?)[»"”]/);
    if (quoted && quoted[1]) targetPhrase = quoted[1].trim();
  }

  // 3. Découpage en mots porteurs de sens (gère aussi les apostrophes françaises : l'enfant, j'aime, d'eau)
  const sourceForWords = targetPhrase || cleanMsg;
  const rawTokens = sourceForWords
    .replace(/[’‘]/g, "'")
    .replace(/\b([ldjnmtsquc])'/gi, "$1 ")
    .replace(/[?.!,;:()[\]{}"«»“”/\\]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean);

  // Si l'utilisateur a ciblé une expression explicite (ex. « bonjour », « merci », « au revoir », « je t'aime »), on garde ses mots utiles !
  const contentWords = rawTokens.filter((w) => {
    const nw = normalizeWord(w);
    if (!nw) return false;
    if (targetPhrase && rawTokens.length <= 4) {
      return !["le", "la", "les", "un", "une", "de", "du", "des", "l", "d"].includes(nw);
    }
    return nw.length > 1 && !STOP_WORDS.has(nw);
  });

  return {
    targetPhrase: targetPhrase || (rawTokens.length <= 3 ? cleanMsg.replace(/[?.!]+$/, "").trim() : ""),
    words: [...new Set(contentWords)],
  };
}

function detectDirection(message) {
  if (/en\s+fran[çc]ais|que\s+veut\s+dire|que\s+signifie/i.test(message)) return "snk2fr";
  if (/en\s+sonink[ée]/i.test(message)) return "fr2snk";
  return "auto";
}

// ── Générateur complet de réponses (100% garanti sur toute question) ──
function buildSingleOrPhraseAnswer(targetPhrase, words, direction) {
  const level = currentLevel();

  // 1. D'abord tester l'expression complète (ex. « bonjour », « lemine ke », « Daga goli »)
  if (targetPhrase) {
    const fullLookup = lookupTerm(targetPhrase);
    const fullPB = lookupPhrasebook(targetPhrase);
    if (fullLookup.exact.length || fullPB.length) {
      return formatRichTermResponse(targetPhrase, fullLookup, fullPB, direction);
    }
  }

  // 2. Phrase entière : chercher les correspondances, puis composer une proposition indicative si besoin.
  if (words.length >= 2) {
    const wordMappings = [];
    for (const w of words.slice(0, 8)) {
      const pb = lookupPhrasebook(w);
      const lk = lookupTerm(w);
      if (pb.length) {
        const distinctForms = new Set(pb.map((phrase) => normalizeLexicalKey(phrase.snk)));
        for (const phrase of pb) {
          wordMappings.push({
            word: w,
            snk: phrase.snk,
            fr: phrase.fr,
            phrase,
            ambiguous: distinctForms.size > 1
          });
        }
        continue;
      }

      // Ne pas réduire un homonyme lexical à la première glose rencontrée.
      // Les entrées exactes restent distinctes; à défaut, un seul rapprochement
      // préfixe est proposé comme piste, sans le confondre avec une équivalence.
      const matchingEntries = lk.exact.length ? lk.exact.slice(0, 4) : lk.starts.slice(0, 1);
      for (const entry of matchingEntries) {
        wordMappings.push({
          word: w,
          snk: entry.soninke,
          fr: entry.francais,
          entry
        });
      }
    }

    const matchingSamples = findMatchingSamples(words);
    let out = "";

    if (matchingSamples.length > 0) {
      out += "**Phrases attestées correspondantes**\n";
      for (const sample of matchingSamples.slice(0, level.maxSamples)) {
        out += formatSampleBlock(sample);
      }
    }

    if (wordMappings.length > 0) {
      out += "**Correspondances mot à mot du lexique**\n";
      out += "*Ces formes sont présentées séparément : la phrase complète n'est pas attestée et aucune phrase n'est assemblée à partir de ces correspondances.*\n\n";
      for (const m of wordMappings.slice(0, level.maxEntries)) {
        if (m.entry) out += formatEntryBullet(m.entry);
        else {
          out += formatPhrasebookBullet(m.phrase);
          if (m.ambiguous) {
            out += "*plusieurs formulations possibles documentées ; aucune variante n'est choisie automatiquement.*\n";
          }
        }
      }
    }

    if (!out) {
      return unknownAnswer(targetPhrase || words.join(" "));
    }

    const exactConfirmedSample = matchingSamples.find((sample) =>
      !isSamplePending(sample) &&
      normalizeWord(sample.french || "").replace(/[?.!…]+$/, "") ===
        normalizeWord(targetPhrase || words.join(" ")).replace(/[?.!…]+$/, "")
    );
    setLinguisticTrace({
      status: exactConfirmedSample ? LINGUISTIC_STATUSES.VALIDATED : LINGUISTIC_STATUSES.UNAVAILABLE,
      sentence: exactConfirmedSample?.soninke || null,
      entryIds: [exactConfirmedSample?.id, ...wordMappings.map((m) => m.entry?.id)].filter(Boolean).map(String),
      sourceIds: wordMappings.map((m) => m.phrase ? phrasebookTraceId(m.phrase) : null).filter(Boolean),
    });
    out += exactConfirmedSample
      ? linguisticStatusLine(LINGUISTIC_STATUSES.VALIDATED)
      : UNAVAILABLE_SENTENCE_MESSAGE + "\n\n";
    out += levelNote();
    return out;
  }

  // 3. Terme unique (ou premier mot clé pertinent)
  const mainTerm = targetPhrase || words[0] || "";
  const lk = lookupTerm(mainTerm);
  const pb = lookupPhrasebook(mainTerm);
  return formatRichTermResponse(mainTerm, lk, pb, direction);
}

function unknownAnswer(term) {
  setLinguisticTrace({ status: LINGUISTIC_STATUSES.UNAVAILABLE, entryIds: [], ruleIds: [], missing: [String(term || "")].filter(Boolean) });
  const level = currentLevel();
  const similar = findSimilarEntries(term, 5).filter((e) => !isExcludedForm(e.soninke));
  let out = "Je ne trouve pas cette forme dans le corpus soninké vérifié. Je ne l'invente pas.\n\n";
  if (similar.length > 0) {
    out += `**Formes les plus proches dans le lexique**\n`;
    for (const e of similar.slice(0, level.maxEntries)) out += formatEntryBullet(e, level !== "debutant");
  } else {
    out += "**Expressions attestées à réutiliser**\n";
    out += soninkeBlock("Xa wouy Diom", "Bonjour ! (salutation respectueuse)", "expression");
    out += soninkeBlock("Toora nta", "Tout va bien.", "expression");
    out += soninkeBlock("Nawari", "Merci.", "mot");
  }
  out += "Précisez le mot, l'orthographe approximative ou le thème (famille, corps, nombres, verbes) : je chercherai dans les entrées attestées.\n\n";
  out += levelNote();
  return out;
}

function formatRichTermResponse(term, lk, pb, direction) {
  const level = currentLevel();
  const exact = lk.exact.filter((e) => !isExcludedForm(e.soninke) && !isEntryPending(e));
  const starts = lk.starts.filter((e) => !isExcludedForm(e.soninke) && !isEntryPending(e));
  const contains = lk.contains.filter((e) => !isExcludedForm(e.soninke) && !isEntryPending(e));
  const results = [...exact];
  const seen = new Set(results.map((e) => e.id));
  for (const e of [...starts, ...contains]) {
    if (seen.has(e.id) || isExcludedForm(e.soninke)) continue;
    results.push(e);
    seen.add(e.id);
    if (results.length >= level.maxEntries) break;
  }
  const visiblePb = pb.filter((p) => !isExcludedForm(p.snk));
  // Pour la forme principale, préférer une relation confirmée lorsqu'elle existe.
  const heroPhrase = visiblePb.find((phrase) => !isPhrasebookPending(phrase)) || visiblePb[0] || null;
  const heroEntry = exact.find((entry) => !isEntryPending(entry)) ||
    results.find((entry) => !isEntryPending(entry)) || exact[0] || results[0] || null;
  const heroSnk = (heroPhrase && heroPhrase.snk) || (heroEntry && heroEntry.soninke) || null;
  const heroFr = (heroPhrase && heroPhrase.fr) || (heroEntry && heroEntry.francais) || "";
  const distinctHeroForms = visiblePb.length
    ? new Set(visiblePb.map((phrase) => normalizeLexicalKey(phrase.snk))).size
    : new Set(exact.map((entry) => normalizeLexicalKey(entry.soninke))).size;
  const heroAmbiguous = distinctHeroForms > 1;

  let response = "";
  if (heroSnk) {
    let heroLabel = heroPhrase && isPhrasebookPending(heroPhrase)
      ? `${heroFr || "Sens à préciser"} · sens à confirmer`
      : !heroPhrase && heroEntry && isEntryPending(heroEntry)
        ? `${heroFr || "Sens à préciser"} · sens à confirmer`
        : (heroFr || "Sens à préciser");
    if (heroAmbiguous) heroLabel += " · plusieurs formulations possibles";
    response += soninkeBlock(heroSnk, heroLabel, visiblePb.length ? "expression" : null);
  }

  if (visiblePb.length > 1) {
    response += "**Expressions proches**\n";
    for (const phrase of visiblePb.filter((item) => item !== heroPhrase).slice(0, level.maxEntries)) {
      response += formatPhrasebookBullet(phrase);
    }
  }

  if (results.length > 0) {
    response += `**Mots associés (${results.length})**\n`;
    for (const e of results.slice(0, level.maxEntries)) {
      response += formatEntryBullet(e, level !== "debutant" && results.length <= 3);
    }
  }

  const samples = findMatchingSamples([term]).filter((sample) => !isSamplePending(sample));
  if (samples.length > 0) {
    response += "**Exemples d'utilisation**\n";
    for (const s of samples.slice(0, level.maxSamples)) {
      response += formatSampleBlock(s);
    }
  }

  if (heroSnk || results.length > 0 || samples.length > 0) {
    const validatedHero = Boolean(
      (heroPhrase && !isPhrasebookPending(heroPhrase)) ||
      (heroEntry && !isEntryPending(heroEntry)) ||
      samples.some((sample) => !isSamplePending(sample))
    );
    setLinguisticTrace({
      status: validatedHero ? LINGUISTIC_STATUSES.VALIDATED : LINGUISTIC_STATUSES.UNAVAILABLE,
      sentence: validatedHero ? heroSnk : null,
      entryIds: [heroEntry?.id, ...results.map((entry) => entry.id)].filter(Boolean).map(String),
      sourceIds: [heroPhrase ? phrasebookTraceId(heroPhrase) : null, ...samples.map((sample) => sample.id)].filter(Boolean).map(String),
    });
    response += levelNote();
    return response;
  }

  return unknownAnswer(term);
}

function classifyTemporalQuestion(message) {
  const text = normalizeWord(String(message || "")).trim();
  if (!text) return null;

  // Preserve ordinary vocabulary, translation and weather questions.
  const exclusions = [
    /\b(traduis|traduire|translate|traduction|comment dire|comment traduire|definition|definis|signifie)\b/u,
    /\b(meteo|weather|quel temps fait|il fait quel temps|temps qu il fait|prevision meteo)\b/u
  ];
  if (exclusions.some((pattern) => pattern.test(text))) return null;

  const intents = [
    { type: "clock", pattern: /\b(quelle?s? heure|heure actuelle|heure locale|heure exacte|il est quelle heure|donne moi l heure|what time is it|current time|local time|clock)\b/u },
    { type: "date", pattern: /\b(quelle date|quelle est la date|date du jour|date actuelle|date exacte|on est le combien|what is the date|current date|today s date)\b/u },
    { type: "weekday", pattern: /\b(quel jour|jour de la semaine|on est quel jour|quel jour sommes nous|what day is it|day of the week)\b/u },
    { type: "month", pattern: /\b(quel mois|mois actuel|mois sommes nous|what month is it|current month)\b/u },
    { type: "year", pattern: /\b(quelle annee|en quelle annee|annee actuelle|annee sommes nous|what year is it|current year)\b/u },
    { type: "season", pattern: /\b(quelle saison|saison actuelle|dans quelle saison|what season is it|current season)\b/u },
    { type: "relative", pattern: /\b(aujourd(?:'| )hui|aujourdhui|today|maintenant|en ce moment|right now|hier|avant hier|yesterday|day before yesterday|demain|apres demain|tomorrow|day after tomorrow|la veille|le lendemain|prochainement|la semaine prochaine|next week|le mois prochain|next month|l annee prochaine|next year|la semaine derniere|last week|le mois dernier|last month|l annee derniere|last year)\b/u },
    { type: "period", pattern: /\b(quel moment de la journee|moment de la journee|matin|matinee|morning|midi|noon|apres midi|afternoon|soir|soiree|evening|minuit|midnight|nuit|night|semaine|week end|weekend|trimestre|semestre|saison|season|siecle|century)\b/u }
  ];

  const matched = intents.filter((item) => item.pattern.test(text)).map((item) => item.type);
  if (!matched.length) return null;

  // A bare lexical query such as "jour en soninké" is not a request for today's date.
  const interrogative = /\b(quel|quelle|quels|quelles|combien|quand|what|when|how|donne|indique|sommes nous|est il|is it)\b/u.test(text);
  const currentAnchor = /\b(aujourd(?:'| )hui|aujourdhui|today|maintenant|right now|actuel|actuelle|actuels|actuelles|en ce moment|prochain|prochaine|next|dernier|derniere|last|hier|yesterday|demain|tomorrow)\b/u.test(text);
  const temporalNoun = /\b(heure|jour|date|mois|annee|semaine|moment|saison|periode|calendrier|time|day|month|year|week|season)\b/u.test(text);
  const bareRelative = /^(aujourd(?:'| )hui|aujourdhui|today|maintenant|right now|hier|avant hier|yesterday|day before yesterday|demain|apres demain|tomorrow|day after tomorrow)[?.! ]*$/u.test(text);
  if (!interrogative && !(currentAnchor && temporalNoun) && !bareRelative) return null;

  return [...new Set(matched)];
}

function isTemporalQuestion(message) {
  return classifyTemporalQuestion(message) !== null;
}

function getTemporalFacts(now = new Date()) {
  const timezone = (() => {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "local"; }
    catch { return "local"; }
  })();
  const options = { timeZone: timezone };
  const formatDate = (date) => new Intl.DateTimeFormat("fr-FR", {
    ...options, weekday: "long", day: "numeric", month: "long", year: "numeric"
  }).format(date);
  const shiftDays = (base, amount) => {
    const date = new Date(base);
    date.setDate(date.getDate() + amount);
    return date;
  };
  const shiftMonths = (base, amount) => {
    const date = new Date(base);
    const day = date.getDate();
    date.setDate(1);
    date.setMonth(date.getMonth() + amount);
    const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    date.setDate(Math.min(day, lastDay));
    return date;
  };
  const shiftYears = (base, amount) => {
    const date = new Date(base);
    const month = date.getMonth();
    const day = date.getDate();
    date.setDate(1);
    date.setFullYear(date.getFullYear() + amount);
    date.setMonth(month);
    const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    date.setDate(Math.min(day, lastDay));
    return date;
  };
  return {
    iso: now.toISOString(),
    timezone,
    date_fr: formatDate(now),
    weekday_fr: new Intl.DateTimeFormat("fr-FR", { ...options, weekday: "long" }).format(now),
    day: new Intl.DateTimeFormat("fr-FR", { ...options, day: "numeric" }).format(now),
    month_fr: new Intl.DateTimeFormat("fr-FR", { ...options, month: "long" }).format(now),
    year: new Intl.DateTimeFormat("fr-FR", { ...options, year: "numeric" }).format(now),
    time_fr: new Intl.DateTimeFormat("fr-FR", {
      ...options, hour: "2-digit", minute: "2-digit"
    }).format(now),
    relative_dates: {
      day_before_yesterday: formatDate(shiftDays(now, -2)),
      yesterday: formatDate(shiftDays(now, -1)),
      tomorrow: formatDate(shiftDays(now, 1)),
      day_after_tomorrow: formatDate(shiftDays(now, 2)),
      last_week: formatDate(shiftDays(now, -7)),
      next_week: formatDate(shiftDays(now, 7)),
      last_month: formatDate(shiftMonths(now, -1)),
      next_month: formatDate(shiftMonths(now, 1)),
      last_year: formatDate(shiftYears(now, -1)),
      next_year: formatDate(shiftYears(now, 1))
    }
  };
}

function temporalLocalFallback(message) {
  const text = normalizeWord(String(message || ""));
  const intents = classifyTemporalQuestion(message) || [];
  const facts = getTemporalFacts();
  const wantsTime = intents.includes("clock") || /\b(heure|horaire|horloge)\b/u.test(text);
  const wantsYear = intents.includes("year");
  const wantsMonth = intents.includes("month");
  const wantsWeekday = intents.includes("weekday");
  const wantsDate = intents.includes("date") || wantsWeekday || /\b(aujourd(?:'| )hui|aujourdhui|today)\b/u.test(text);
  const wantsSeason = intents.includes("season");
  const wantsPeriod = intents.includes("period") || /\b(moment|periode)\b/u.test(text);
  let out = "**Repères temporels exacts**\n";
  // La date du jour ne doit pas être ajoutée si la question vise une date relative.

  if (wantsWeekday) out += "Jour de la semaine : " + facts.weekday_fr + ".\n";
  if (wantsTime) out += "Heure locale : " + facts.time_fr + ".\n";
  if (wantsMonth) out += "Mois actuel : " + facts.month_fr + ".\n";
  if (wantsYear) out += "Année : " + facts.year + ".\n";
  if (wantsSeason) out += "Saison : je ne déduis pas une saison locale sans calendrier régional fiable.\n";
  if (wantsPeriod) out += "Moment de la journée : " + (Number(facts.time_fr.slice(0, 2)) < 12 ? "matin" : Number(facts.time_fr.slice(0, 2)) < 18 ? "après-midi" : "soir") + ".\n";

  const relativeDate = (() => {
    const shifted = new Date();
    const relativeRules = [
      { pattern: /\b(avant hier|day before yesterday)\b/u, days: -2, label: "avant-hier" },
      { pattern: /\b(hier|veille|yesterday)\b/u, days: -1, label: "hier" },
      { pattern: /\b(apres demain|day after tomorrow)\b/u, days: 2, label: "après-demain" },
      { pattern: /\b(demain|lendemain|tomorrow)\b/u, days: 1, label: "demain" },
      { pattern: /\b(semaine prochaine|next week)\b/u, days: 7, label: "la semaine prochaine" },
      { pattern: /\b(semaine derniere|last week)\b/u, days: -7, label: "la semaine dernière" }
    ];
    for (const rule of relativeRules) {
      if (rule.pattern.test(text)) {
        shifted.setDate(shifted.getDate() + rule.days);
        return { label: rule.label, facts: getTemporalFacts(shifted) };
      }
    }
    const monthRule = /\b(mois prochain|next month|mois dernier|last month)\b/u.exec(text);
    if (monthRule) {
      const next = /prochain|next/u.test(monthRule[0]);
      const originalDay = shifted.getDate();
      shifted.setDate(1);
      shifted.setMonth(shifted.getMonth() + (next ? 1 : -1));
      const lastDay = new Date(shifted.getFullYear(), shifted.getMonth() + 1, 0).getDate();
      shifted.setDate(Math.min(originalDay, lastDay));
      return { label: next ? "le mois prochain" : "le mois dernier", facts: getTemporalFacts(shifted) };
    }
    const yearRule = /\b(annee prochaine|next year|annee derniere|last year)\b/u.exec(text);
    if (yearRule) {
      const next = /prochaine|next/u.test(yearRule[0]);
      const originalMonth = shifted.getMonth();
      const originalDay = shifted.getDate();
      shifted.setDate(1);
      shifted.setFullYear(shifted.getFullYear() + (next ? 1 : -1));
      shifted.setMonth(originalMonth);
      const lastDay = new Date(shifted.getFullYear(), shifted.getMonth() + 1, 0).getDate();
      shifted.setDate(Math.min(originalDay, lastDay));
      return { label: next ? "l’année prochaine" : "l’année dernière", facts: getTemporalFacts(shifted) };
    }
    return null;
  })();
  if (relativeDate) out += "Date de " + relativeDate.label + " : " + relativeDate.facts.date_fr + ".\n";
  if (wantsDate && !relativeDate) out += "Date locale : " + facts.date_fr + ".\n";

  const lexical = [];
  if (/\b(aujourd(?:'| )hui|aujourdhui|today)\b/u.test(text) || (wantsDate && !relativeDate)) lexical.push(["lenki", "aujourd’hui"]);
  if (/\b(jour|date|semaine|weekday)\b/u.test(text)) lexical.push(["koota", "jour"]);
  if (/\b(hier|veille|yesterday)\b/u.test(text)) lexical.push(["daru", "hier"]);
  if (/\b(demain|lendemain|tomorrow)\b/u.test(text)) lexical.push(["xunbane", "demain"]);
  if (/\b(matin|matinee)\b/u.test(text)) lexical.push(["suxuba", "matin"]);
  if (/\b(semaine)\b/u.test(text)) lexical.push(["koye", "semaine"]);
  if (lexical.length) {
    out += "\n**Mots soninkés attestés disponibles**\n";
    for (const [form, meaning] of lexical) out += soninkeBlock(form, meaning, "mot");
  }
  out += "\nJe donne les faits calendaires exacts. Pour les exprimer en phrase soninkée, j’utilise uniquement une phrase complète ou une règle grammaticale déjà validée ; je ne transforme pas des mots isolés en phrase.";
  return out;
}

function generateResponse(message) {
  const trimmed = String(message || "").trim();
  const lower = trimmed.toLocaleLowerCase("fr");
  const ortho = normalizeSoninkeOrtho(trimmed);
  const direction = detectDirection(trimmed);
  const level = currentLevel();
  setLinguisticTrace({ status: LINGUISTIC_STATUSES.UNAVAILABLE, entryIds: [], ruleIds: [] });

  // Les questions calendaires utilisent l'horloge locale réelle, jamais une date devinée.
  if (isTemporalQuestion(trimmed)) return temporalLocalFallback(trimmed);

  // 0. Forme explicitement écartée (non soninké) : jamais présentée comme du soninké
  const excludedMatch = [...state.guard].find(
    (g) => g && (lower === g || ortho === normalizeSoninkeOrtho(g))
  );
  if (excludedMatch) {
    return `Cette forme n'est pas retenue comme soninké par le contrôle linguistique de SoninkeGPT. Elle n'est donc pas présentée comme une traduction soninké.\n\n` +
      `**Exprimer cette idée en soninké attesté**\n` +
      soninkeBlock("Nawari", "Merci.", "mot") +
      soninkeBlock("Xa wouy Diom", "Bonjour ! (salutation respectueuse)", "expression") +
      `Consultez le lexique pour la forme réellement attestée. Si vous êtes locuteur référent, signalez la forme à valider : elle sera ajoutée après vérification.\n\n`;
  }

  // Parcours pédagogique : progression explicite, sans répétition automatique.
  const courseReply = handleCourseRequest(lower);
  if (courseReply) return courseReply;

  // 0 bis. Recherche exacte d'expressions françaises déjà présentes dans le corpus.
  // Priorité aux phrases attestées, aux exemples et aux enregistrements complets :
  // ne pas remplacer une expression précise par une liste générale de salutations.
  const exactFrenchQuery = normalizeWord(
    trimmed
      .replace(/^[«"'“”]+|[»"'“”]+$/g, "")
      .replace(/^(?:traduis?|traduire|comment dit[- ]on|comment dire|que signifie)\s+(?:en sonink[ée]\s+)?/i, "")
      .replace(/[.!?;:,]+$/g, "")
  );
  if (exactFrenchQuery.split(/\s+/).filter(Boolean).length >= 2) {
    const exactExpressions = [];
    const seenExactExpressions = new Set();
    const addExactExpression = (snk, fr, note = "", pending = false) => {
      if (!snk || normalizeWord(snk).split(/\s+/).length < 2 || isExcludedForm(snk)) return;
      // Les tons et le statut font partie de l'identité d'une relation.
      const key = [
        normalizeLexicalKey(snk),
        normalizeWord(fr || trimmed),
        pending ? "pending" : "confirmed"
      ].join("|");
      if (seenExactExpressions.has(key)) return;
      seenExactExpressions.add(key);
      exactExpressions.push({ snk, fr: fr || trimmed, note, pending });
    };
    for (const p of PHRASEBOOK) {
      if (normalizeWord(p.fr).replace(/[.!?;:,]+$/g, "") === exactFrenchQuery) {
        addExactExpression(p.snk, p.fr, p.note, isPhrasebookPending(p));
      }
    }
    const pendingExactSamples = [];
    for (const sample of state.samples) {
      if (normalizeWord(sample.french || "").replace(/[.!?;:,]+$/g, "") !== exactFrenchQuery) continue;
      if (isSamplePending(sample)) {
        pendingExactSamples.push(sample);
        continue;
      }
      addExactExpression(sample.soninke, sample.french, "", false);
    }
    for (const audio of state.audioByWord.values()) {
      if (normalizeWord(audio.francais || "").replace(/[.!?;:,]+$/g, "") === exactFrenchQuery) {
        addExactExpression(audio.text, audio.francais, "Enregistrement présent dans la mémoire audio");
      }
    }
    for (const entry of state.entries) {
      if (isEntryPending(entry)) continue;
      if (normalizeWord(entry.francais || "").replace(/[.!?;:,]+$/g, "") === exactFrenchQuery) {
        addExactExpression(entry.soninke, entry.francais, "", false);
      }
    }
    if (!exactExpressions.length && pendingExactSamples.length) {
      setLinguisticTrace({ status: LINGUISTIC_STATUSES.UNAVAILABLE, entryIds: pendingExactSamples.map((sample) => String(sample.id || "")).filter(Boolean) });
      return "Cette correspondance reste à confirmer avant toute traduction.\n\n" + levelNote();
    }
    if (exactExpressions.length) {
      let out = "**Traduction**\n";
      for (const item of exactExpressions.slice(0, 5)) {
        const label = item.pending
          ? `${item.fr} · sens à confirmer`
          : item.fr;
        out += soninkeBlock(item.snk, label, "expression");
      }
      {
        const confirmedExact = exactExpressions.find((item) => !item.pending);
        setLinguisticTrace({
          status: confirmedExact ? LINGUISTIC_STATUSES.VALIDATED : LINGUISTIC_STATUSES.UNAVAILABLE,
          sentence: confirmedExact?.snk || null,
          sourceIds: exactExpressions.map((item) => `phrasebook:${normalizeLexicalKey(item.snk)}`),
        });
      }
      out += `L’expression complète est prioritaire sur les mots isolés.\n\n${levelNote()}`;
      return out;
    }
  }

  // 1.1 Salutation adressée à maman : respecter la traduction exacte validée par le référent.
  if (/^(bonjour|salut|coucou)\s+(maman|mère|ma mère)[!.?\s]*$/i.test(trimmed)) {
    setLinguisticTrace({ status: LINGUISTIC_STATUSES.VALIDATED, sentence: "an wouydiom ma", sourceIds: [phrasebookTraceId(PHRASEBOOK.find((p) => p.snk === "an wouydiom ma"))].filter(Boolean) });
    return `SoninkeGPT vous salue en soninké.\n` +
      soninkeBlock("an wouydiom ma", "Bonjour maman.", "expression") +
      `Cette formule est distincte de la salutation respectueuse au pluriel.\n\n` +
      levelNote();
  }

  // 1. Salutations directes
  const isDirectGreeting =
    !/tradui|comment\s+dit|comment\s+dire|signifie|veut\s+dire/i.test(lower) &&
    (/^(bonjour|bonsoir|salut|hello|hi|hey|coucou|xa\s*wouy|wouy\s*diom|an\s*wouydiom|bisimilla|a\s*jaara|a\s*jarra)\b/i.test(lower) ||
      /^(xawuydiom|wuy ?jom|anwuyjom)/.test(ortho)) &&
    trimmed.length < 48;

  if (isDirectGreeting) {
    setLinguisticTrace({ status: LINGUISTIC_STATUSES.VALIDATED, sentence: "Xa wouy Diom", sourceIds: [phrasebookTraceId(PHRASEBOOK.find((p) => p.snk === "Xa wouy Diom"))].filter(Boolean) });
    return `SoninkeGPT vous salue en soninké.\n` +
      soninkeBlock("Xa wouy Diom", "Bonjour ! Salutation respectueuse (pluriel).", "expression") +
      soninkeBlock("an wouydiom", "Bonjour à une personne.", "expression") +
      soninkeBlock("an moxo", "Bonjour, comment ça va ? (singulier).", "expression") +
      soninkeBlock("qa moxo", "Bonjour, comment ça va ? (pluriel).", "expression") +
      soninkeBlock("bisimilla", "Bienvenue, bonne arrivée.", "expression") +
      `Écrivez votre question ou utilisez le micro. Chaque forme est lue avec la voix de référence lorsqu'un enregistrement existe.\n\n` +
      levelNote();
  }

  // 2. Comment ça va ?
  if (!/tradui|comment\s+dit/i.test(lower) && /^(comment (vas|allez)|ça va|ca va|an moxo|qa moxo|toora)\b/i.test(lower) && trimmed.length < 56) {
    return `**La conversation de tous les jours**\n` +
      soninkeBlock("an moxo", "Comment ça va ? (à une personne).", "expression") +
      soninkeBlock("qa moxo", "Comment allez-vous ? (pluriel).", "expression") +
      soninkeBlock("Toora nta", "Tout va bien.", "expression") +
      soninkeBlock("toora su nta", "Tu vas bien.", "expression") +
      `Choisissez la formule adaptée à votre interlocuteur ; cette réponse ne remplace pas une leçon complète.\n\n` +
      levelNote();
  }

  // 3. Remerciements : distinguer la forme confirmée du candidat lexical.
  if (!/tradui|comment\s+dit|comment\s+dire/i.test(lower) && /^nawaari\b/i.test(lower) && trimmed.length < 36) {
    return `**Forme à vérifier**\n` +
      `« nawaari » apparaît dans une entrée lexicale candidate. Son statut reste à vérifier : je ne la présente donc pas comme une variante confirmée de « nawari ».\n\n` +
      `La forme confirmée dans le corpus pour « merci » est **Nawari**.\n\n` +
      levelNote();
  }
  if (!/tradui|comment\s+dit|comment\s+dire/i.test(lower) && /^(merci|nawari)\b/i.test(lower) && trimmed.length < 36) {
    return `**Remercier en soninké**\n` +
      soninkeBlock("Nawari", "Merci.", "mot") +
      `Cette leçon porte sur le mot « merci » uniquement. Pour traduire une phrase entière, il faut disposer de sa formulation complète validée.\n\n` +
      levelNote();
  }

  // 4. Au revoir
  if (!/tradui|comment\s+dit|comment\s+dire/i.test(lower) && /^(au revoir|adieu|bye|à bient[ôo]t|a bientot|bonne nuit|oyi waxati|hali telle)\b/i.test(lower) && trimmed.length < 40) {
    return `**Prendre congé en soninké**\n` +
      soninkeBlock("oyi waxati", "Au revoir.", "expression") +
      soninkeBlock("hali telle", "Au revoir, à bientôt.", "expression") +
      levelNote();
  }

  // 5. Présentation / identité
  if (/(qui es[- ]tu|qui [êe]tes[- ]vous|tu es qui|c'est quoi soninkegpt|pr[ée]sente[- ]toi|ton nom)/i.test(lower)) {
    return `Je suis SoninkeGPT, ton assistant dédié à la découverte et à l'apprentissage de la langue soninkée. Je t'aide à apprendre, comprendre et pratiquer grâce à un corpus linguistique et audio authentique.\n\n` +
      `**Se présenter avec des formes attestées**\n` +
      soninkeBlock("Xa wouy Diom", "Bonjour ! (salutation respectueuse)", "expression") +
      soninkeBlock("nké", "je, moi", "mot") +
      soninkeBlock("an", "tu, toi", "mot") +
      soninkeBlock("sefe", "parler", "mot") +
      `Une phrase complète de présentation n'est pas encore enregistrée dans le corpus : je ne l'invente pas. Elle sera publiée après validation par le référent.\n\n` +
      `Niveau actuel : **${level.label}**. ${level.guidance}`;
  }

  // 6. Apprendre un nombre précis de mots
  if (/(apprends[- ]moi|donne[- ]moi)\s+(\d+|cinq|5|dix|10)\s+mots/i.test(lower)) {
    return fiveWordsAnswer();
  }

  // 7. Raconter une histoire (aucune histoire validée dans le corpus)
  if (/raconte[^-]*(une |moi une )?histoire|histoire en sonink/i.test(lower)) {
    let out = `Je ne dispose pas encore d'une histoire soninké enregistrée et validée : je ne vais pas en inventer une.\n\n`;
    out += `**Matière attestée disponible pour construire un récit**\n`;
    for (const sample of state.samples.slice(0, Math.max(3, level.maxSamples))) {
      out += formatSampleBlock(sample);
    }
    out += `Une histoire authentique doit être racontée par un locuteur, enregistrée avec la voix de référence, puis validée. Le corpus est ouvert à cet ajout.\n\n`;
    out += levelNote();
    return out;
  }

  // 8. Proverbes du corpus : les enregistrements associés sont lus via findAudioInfo().
  if (/proverbe/i.test(lower)) {
    const proverbs = (state.referenceCorpusRecords || []).filter((item) => item.type === "proverbe");
    if (proverbs.length) {
      return `**Proverbes soninké attestés dans le corpus**\n` +
        proverbs.slice(0, 5).map((item) =>
          soninkeBlock(item.soninke, item.french, "proverbe") +
          (item.notes ? `Explication : ${item.notes}\n\n` : "")
        ).join("") +
        `Les enregistrements disponibles peuvent être écoutés avec le bouton audio de chaque fiche.\n\n` +
        levelNote();
    }
    return `Aucun proverbe soninké n'est encore validé dans le corpus de SoninkeGPT. Je préfère vous le dire plutôt que d'inventer un proverbe.\n\n` +
      `**Expressions attestées à utiliser en attendant**\n` +
      soninkeBlock("Xa wouy Diom", "Bonjour ! (salutation respectueuse)", "expression") +
      soninkeBlock("Toora nta", "Tout va bien.", "expression") +
      soninkeBlock("bisimilla", "Bienvenue, bonne arrivée.", "expression") +
      `Un proverbe pourra être ajouté avec son enregistrement et sa validation par le référent.\n\n` +
      levelNote();
  }

  // 9. Corriger une phrase
  if (/corrige|corriger ma phrase|correction de ma phrase/i.test(lower)) {
    const quoted = trimmed.match(/[«"“]([^»"”]+)[»"”]/);
    if (quoted && quoted[1].trim()) return proofreadPhrase(quoted[1].trim());
    return `Indiquez votre phrase entre guillemets, par exemple : « an wouydiom ».\n\n` +
      `**Méthode de correction**\n` +
      `- chaque mot est comparé au lexique soninké et aux enregistrements de référence ;\n` +
      `- un mot inconnu est signalé, jamais remplacé par une invention ;\n` +
      `- l'ordre grammatical d'une phrase complète doit être validé par un locuteur référent.\n\n` +
      levelNote();
  }

  // 10. « Traduis cette phrase » sans phrase fournie
  if (/traduis cette phrase|traduire cette phrase|traduis une phrase/i.test(lower)) {
    let out = `Quelle phrase souhaitez-vous traduire ? Écrivez-la après votre demande, par exemple : « La femme mange le riz ».\n\n`;
    out += `**Exemples de phrases déjà attestées dans le corpus**\n`;
    for (const sample of state.samples.slice(0, Math.max(2, level.maxSamples))) {
      out += formatSampleBlock(sample);
    }
    out += `Le sens est toujours donné dans l'ordre SONINKÉ → FRANÇAIS.\n\n`;
    out += levelNote();
    return out;
  }

  // 11. Conversation quotidienne
  if (/conversation quotidienne|dialogue (du|de) quotidien|parler tous les jours/i.test(lower)) {
    return `**Conversation quotidienne en soninké**\n` +
      soninkeBlock("Xa wouy Diom", "Bonjour ! (salutation respectueuse)", "expression") +
      soninkeBlock("an moxo ?", "Comment ça va ? (singulier)", "expression") +
      soninkeBlock("Toora nta", "Tout va bien.", "expression") +
      soninkeBlock("nawari", "Merci.", "mot") +
      soninkeBlock("oyi waxati", "Au revoir.", "expression") +
      `Écoutez chaque réplique et répétez-la : toutes les formes sont attestées dans le corpus.\n\n` +
      levelNote();
  }

  // 12. Thème : tête, visage et corps
  if (/(visage|corps humain|parties du corps|t[êe]te et visage)/i.test(lower)) {
    const hf = state.entries.filter((e) => /partie_du_corps|tete_visage/i.test((e.categorie || "") + " " + (e.source || "")) && !isExcludedForm(e.soninke));
    let res = `**Le visage et le corps en soninké**\n`;
    for (const e of hf.slice(0, level.maxEntries)) res += formatEntryBullet(e);
    res += `\n${levelNote()}`;
    return res;
  }

  // 13. Thème : jours de la semaine
  if (/jours? de la semaine|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche/i.test(lower) && /jour|semaine/i.test(lower)) {
    const days = state.entries.filter((e) => /lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche/i.test(e.francais || "") && !isExcludedForm(e.soninke));
    let res = `**Les jours en soninké**\n`;
    for (const e of days.slice(0, level.maxEntries)) res += formatEntryBullet(e);
    res += soninkeBlock("lenki", "aujourd'hui", "mot");
    res += soninkeBlock("daru", "hier", "mot");
    res += soninkeBlock("koota su", "chaque jour", "expression");
    res += `\n${levelNote()}`;
    return res;
  }

  // 14. Thème : nombres
  if (/nombres?|num[ée]ros?|chiffres?|compter en sonink/i.test(lower)) {
    const nums = state.entries.filter((e) => /nombre|num[ée]ral/i.test(e.categorie || "") && !isExcludedForm(e.soninke));
    let res = `**Compter en soninké**\n`;
    for (const e of nums.slice(0, Math.max(6, level.maxEntries))) res += formatEntryBullet(e);
    res += `\n${levelNote()}`;
    return res;
  }

  // 15. Thème : famille
  if (/famille|parent/i.test(lower) && !/tradui/i.test(lower)) {
    return `**La famille en soninké**\n` +
      soninkeBlock("baaba", "père, papa", "mot") +
      soninkeBlock("saaxe", "mère, maman", "mot") +
      soninkeBlock("lemine", "enfant", "mot") +
      soninkeBlock("yaxare", "femme", "mot") +
      soninkeBlock("yugo", "homme", "mot") +
      soninkeBlock("ka", "maison", "mot") +
      `\n${levelNote()}`;
  }

  // 16. Mots de base / apprentissage
  if (/mot[s]? de base|vocabulaire de base|quelques mots|premiers mots|apprends-moi|apprendre le sonink|le[çc]on|enseigne|parle[- ]moi en sonink|phrase[s]? en sonink/i.test(lower)) {
    return basicsAnswer();
  }

  // 17. Culture soninké
  if (/culture|peuple sonink|empire du ghana|ghana|wagadu|tradition orale|griot|geseru|c[ée]r[ée]monie|castes traditionnelles/i.test(lower)) {
    return `**La culture et l'histoire soninké (Wagadu)**\n\n` +
      `Le peuple soninké (aussi appelé Sarakolé, Marka ou Wakore) est à l'origine de l'empire du Wagadu (Ghana), l'un des grands ensembles politiques d'Afrique de l'Ouest. La langue soninké appartient à la famille mandé et est parlée au Mali, en Mauritanie, au Sénégal, en Gambie, en Guinée-Bissau, en Côte d'Ivoire et dans la diaspora.\n\n` +
      `La tradition orale, portée notamment par les geseru, transmet l'histoire, les patronymes et les valeurs de solidarité communautaire.\n\n` +
      `**Formes attestées liées à l'accueil**\n` +
      soninkeBlock("Xa wouy Diom", "Salutation de paix et de respect.", "expression") +
      soninkeBlock("bisimilla", "Hospitalité, bonne arrivée.", "expression") +
      `Le corpus réunit **${state.entries.length} entrées** et **${state.audioReferenceCount()} enregistrements de référence**.\n\n` +
      levelNote();
  }

  // 18. Prononciation et audio
  if (/prononciation|audios?|écouter|entendre|enregistrement|voix/i.test(lower) && !/tradui|comment\s+dit|signifie/i.test(lower)) {
    return `**La voix de référence**\n\n` +
      `Tous les contenus audio de SoninkeGPT utilisent la voix de référence du corpus : mots, expressions, salutations, traductions, réponses et favoris. Aucune voix synthétique du navigateur n'est utilisée.\n\n` +
      soninkeBlock("Daga goli", "Aller au travail.", "expression") +
      soninkeBlock("Li taxu", "Assieds-toi.", "expression") +
      soninkeBlock("lemine ke", "L'enfant.", "expression") +
      soninkeBlock("maro ke", "Le riz.", "expression") +
      soninkeBlock("koota su", "Chaque jour.", "expression") +
      `**Pour écouter :** sélectionnez « Écouter » sur n'importe quelle forme, utilisez le bouton micro, ou ouvrez le lexique et son filtre Audios. Si un enregistrement manque, SoninkeGPT l'indique au lieu de le remplacer par une autre voix.\n\n` +
      levelNote();
  }

  // 19. Aide
  if (/^(aide|help|que peux-tu|que pouvez-vous|capacit[ée]s|fonctionnalit[ée]s|comment [cç]a marche)/i.test(lower)) {
    return `**Ce que fait SoninkeGPT**\n\n` +
      `- Traduction français ↔ soninké, uniquement avec des formes attestées.\n` +
      `- Assistant vocal : écoute, enregistrement et réponse avec la voix de référence.\n` +
      `- Niveaux débutant, intermédiaire et avancé.\n` +
      `- Favoris : enregistrez un mot, une phrase ou une expression pour le réécouter.\n` +
      `- Lexique et audios : ${state.entries.length} entrées, ${state.audioReferenceCount()} enregistrements.\n\n` +
      `Chaque réponse pédagogique est présentée dans l'ordre SONINKÉ → FRANÇAIS, avec le statut de validation de la forme.\n\n` +
      levelNote();
  }

  // 19b. Composition grammaticale d'une phrase complète (S-Aux-O-V / S-V-Complément)
  //      selon les règles du référent, uniquement avec des mots attestés.
  if (!/^(présente-toi|c'est quoi|qui es-tu)\b/i.test(lower)) {
    const sentenceSrc = sentenceToCompose(trimmed);
    if (sentenceSrc) {
      const reply = grammarAnswer(sentenceSrc);
      if (reply) return reply;
    }
  }

  // 20. Recherche lexicale & traduction
  const { targetPhrase, words } = extractTargetPhraseAndWords(trimmed);
  return buildSingleOrPhraseAnswer(targetPhrase, words, direction);
}

// Cinq mots attestés par le référent, avec la voix de référence.
function fiveWordsAnswer() {
  const preferred = ["daga", "sefe", "yige", "mini", "goli", "xanu", "ri", "safa", "ka", "nawari"];
  const picked = [];
  const seen = new Set();
  const add = (entry) => {
    const key = normalizeWord(entry.soninke);
    if (!key || seen.has(key) || isExcludedForm(entry.soninke)) return false;
    seen.add(key);
    picked.push(entry);
    return true;
  };

  for (const form of preferred) {
    const entry = state.entries.find((e) => normalizeWord(e.soninke) === form
      && attestationOf(e.soninke).level === "referent"
      && !!findAudioInfo(e.soninke));
    if (entry) add(entry);
    if (picked.length === 5) break;
  }
  if (picked.length < 5) {
    for (const entry of state.entries) {
      if (picked.length >= 5) break;
      const key = normalizeWord(entry.soninke);
      if (key.includes(" ")) continue;
      if (attestationOf(entry.soninke).level !== "referent" || !findAudioInfo(entry.soninke)) continue;
      add(entry);
    }
  }

  let out = `**Cinq mots soninké à retenir**\n`;
  for (const entry of picked) out += formatEntryBullet(entry);
  out += `Touchez « Écouter » sur chaque mot, puis répétez-le à voix haute.\n\n`;
  out += levelNote();
  return out;
}

function basicsAnswer() {
  let response = `**L'essentiel du soninké**\n`;
  response += `**Salutations et politesse**\n`;
  response += soninkeBlock("Xa wouy Diom", "Bonjour ! (salutation respectueuse)", "expression");
  response += soninkeBlock("an wouydiom", "Bonjour à une personne.", "expression");
  response += soninkeBlock("Toora nta", "Tout va bien.", "expression");
  response += soninkeBlock("nawari", "Merci.", "mot");
  response += soninkeBlock("oyi waxati", "Au revoir.", "expression");

  response += `**Verbes et noms du corpus**\n`;
  for (const w of ["daga", "sefe", "yige", "mini", "goli", "xanu", "maro", "lemine"]) {
    const match = state.entries.find((e) => normalizeWord(e.soninke) === w && !isExcludedForm(e.soninke));
    if (match) response += formatEntryBullet(match);
  }

  if (state.samples.length) {
    response += `**Phrases parallèles attestées**\n`;
    for (const sample of state.samples.slice(0, currentLevel().maxSamples)) {
      response += formatSampleBlock(sample);
    }
  }
  response += levelNote();
  return response;
}

// Contrôle mot à mot d'une phrase fournie par l'utilisateur.
function proofreadPhrase(phrase) {
  const tokens = String(phrase).split(/\s+/).filter(Boolean).slice(0, 20);
  const rows = tokens.map((raw) => {
    const clean = raw.replace(/^[«»"'“”.,!?;:()]+|[»«"'“”.,!?;:()]+$/g, "");
    return { raw, clean, att: attestationOf(clean) };
  });
  const unknown = rows.filter((r) => (ATTESTATION[r.att.level]?.rank ?? 0) < 2);

  let out = `**Analyse de « ${phrase} »**\n`;
  for (const row of rows) {
    if (!row.clean) continue;
    const label = row.att.label || "Non attesté dans le corpus";
    out += `- **${row.clean}** : ${label}\n`;
  }
  out += `\n`;
  if (unknown.length) {
    out += `**Formes non vérifiées : ${unknown.map((r) => r.clean).join(", ")}**\n\n`;
    out += `Je ne propose pas de correction inventée : une correction n'est fiable que si elle est attestée. Soumettez ces formes au référent pour validation.\n\n`;
  } else {
    out += `Chaque mot est attesté séparément dans le corpus. L'ordre et l'accord de la phrase complète restent à valider par un locuteur référent.\n\n`;
  }
  out += levelNote();
  return out;
}

// ── Icônes SVG (aucune dépendance, aucun emoji décoratif) ──
const ICONS = {
  speaker: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M11 5L6 9H2.5v6H6l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>',
  speakerLarge: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M11 5L6 9H2.5v6H6l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.8 5.2a9.5 9.5 0 0 1 0 13.6"/></svg>',
  star: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>',
  starFilled: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>',
  copy: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg>',
  translate: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 7h11l-2.5-2.5M20 17H9l2.5 2.5"/></svg>',
  trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
};

// Bloc SONINKÉ ↓ TRADUCTION FRANÇAISE
function canPlaySoninkePairAudio(form, type) {
  const text = String(form || "").trim();
  if (!text) return false;
  if (findAudioInfo(text)) return true;
  if (text.split(/\s+/).length === 1) return false;

  // Une phrase ne peut être assemblée que si elle est attestée comme phrase
  // complète et que chaque segment possède un enregistrement de référence.
  const key = normalizeWord(text);
  const approvedPhrase = PHRASEBOOK.some((p) =>
    !/à confirmer|à rechercher|à produire|à valider/i.test(String(p.note || "")) &&
    [p.snk, ...(p.alt || [])].some((candidate) => normalizeWord(candidate) === key)
  ) || state.samples.some((sample) =>
    normalizeWord(sample.soninke) === key && !isSamplePending(sample)
  );
  return approvedPhrase && buildSoninkePhraseSegments(text).length > 0;
}

// Bloc SONINKÉ ↓ TRADUCTION FRANÇAISE
function renderSoninkePair(rawSnk, rawFr, rawType) {
  const snk = String(rawSnk || "").trim();
  const fr = String(rawFr || "").trim();
  if (!snk) return "";
  const att = attestationOf(snk);
  if (att.level === "unknown" || att.level === "excluded") {
    return '<div class="soninke-pair soninke-pair-unverified" role="note"><strong>Forme non affichée</strong><p>Cette forme ne possède pas de correspondance attestée dans le corpus validé.</p></div>';
  }
  const type = ["mot", "phrase", "expression"].includes(rawType)
    ? rawType
    : snk.split(/\s+/).length > 1 ? "phrase" : "mot";
  const fav = isFavorite(snk, fr);
  const safeSnk = esc(snk);
  const safeFr = esc(fr);
  const hasAudio = canPlaySoninkePairAudio(snk, type);
  const audioButton = '<button type="button" class="audio-play-btn audio-inline-btn' +
    (hasAudio ? '' : ' audio-unavailable') + '" data-audio-word="' + safeSnk +
    '" title="' + (hasAudio ? 'Écouter cette forme avec la voix de référence' : 'Audio de référence indisponible pour cette forme') +
    '" aria-label="Écouter ' + safeSnk + '"' + (hasAudio ? '' : ' disabled') + '>' + ICONS.speaker + '</button>';
  return '<div class="soninke-pair" data-snk="' + safeSnk + '" data-fr="' + safeFr + '">' +
    '<div class="pair-snk-row">' +
      '<div class="pair-snk-block"><span class="pair-lang is-target">Soninké</span>' +
      '<span class="pair-snk" lang="snk">' + safeSnk + '</span></div>' +
      audioButton +
      '<button type="button" class="fav-toggle' + (fav ? ' is-favorite' : '') +
      '" data-fav-snk="' + safeSnk + '" data-fav-fr="' + safeFr + '" data-fav-type="' + type +
      '" aria-pressed="' + (fav ? 'true' : 'false') + '" aria-label="' +
      (fav ? 'Retirer des favoris' : 'Ajouter aux favoris') + ': ' + safeSnk + '">' +
      (fav ? ICONS.starFilled : ICONS.star) + '</button>' +
    '</div><div class="pair-arrow" aria-hidden="true">↓</div>' +
    '<span class="pair-lang">Français</span><div class="pair-fr">' + safeFr + '</div>' +
    '<div class="pair-foot"><span class="pair-badge ' + att.cls + '">' + att.label + '</span></div></div>';
}

// Les réponses proposent une écoute au niveau de chaque paire mot/phrase.
// Le bouton général reste disponible pour écouter toutes les formes successivement.
function decorateInlineSoninkeAudio(sourceText) {
  return { text: String(sourceText || ""), buttons: [] };
}

function renderMarkdown(text) {
  // L'interface privilégie l'apprentissage : les métadonnées internes ne sont
  // pas répétées dans chaque réponse. Les contrôles de fiabilité restent côté moteur.
  const source = String(text || "").split(/\r?\n/)
    .filter(line => !/^\s*(?:statut(?: dans le corpus)?|présence dans le corpus|source interne)\s*[:：]/i.test(line))
    .join("\n");
  const isLesson = /^(?:#{1,6}\s*)?Leçon\s+\d+\s*:/im.test(source.trim());
  const prepared = source.replace(
    /^🇸🇳[ \t]*(.+?)[ \t]*\r?\n(?:[ \t]*🔊[^\r\n]*\r?\n)?[ \t]*🇫🇷[ \t]*(.+)$/gm,
    (_, snk, fr) => `{{pair:${snk.trim()}|${fr.trim()}|phrase}}`
  );
  const inlineAudio = decorateInlineSoninkeAudio(prepared);
  let html = esc(inlineAudio.text);
  html = html.replace(/@@SONINKE_AUDIO_BUTTON_(\d+)@@/g, (_, index) => inlineAudio.buttons[Number(index)] || "");
  html = html.replace(/\{\{pair:([^|}]+)\|([^|}]*)\|?([^|}]*)\}\}/g,
    (_, snk, fr, type) => renderSoninkePair(snk, fr, (type || "").trim())
  );
  html = html.replace(/\{\{audio:([^}]+)\}\}/g, (_, rawWord) => {
    const word = rawWord.trim();
    const safeWord = esc(word);
    const hasReferenceAudio = !!findAudioInfo(word);
    const title = esc(hasReferenceAudio
      ? `Écouter « ${word} » avec la voix de référence`
      : `Aucun enregistrement de référence pour « ${word} » : aucun substitut synthétique n'est utilisé`);
    return `<span class="soninke-audio-text" title="${title}" lang="snk">${safeWord}</span>`;
  });
  html = html.replace(/\x60\x60\x60(\w*)\n([\s\S]*?)\x60\x60\x60/g, (_, lang, code) =>
    `<pre><code class="language-${lang}">${code.trim()}</code></pre>`
  );
  html = html.replace(/\x60([^\x60]+)\x60/g, "<code>$1</code>");
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  html = html.replace(/^(?:#{1,6}[ \t]*)?(Leçon\s+\d+\s*:\s*.+)$/gim,
    '<h3 class="lesson-card-title">$1</h3>');
  html = html.replace(/^#{1,6}[ \t]*(.+)$/gm,
    '<h4 class="lesson-section-title">$1</h4>');
  html = html.replace(/^((?:📖|🎯)[ \t]*.+)$/gm,
    '<h4 class="lesson-section-title">$1</h4>');
  html = html.replace(/(<\/h[34]>)(?=\r?\n)/g, "$1\n\n");
  html = html.replace(/^---$/gm, "<hr>");
  html = html.replace(/^  - (.+)$/gm, '<li class="sub-li">$1</li>');
  html = html.replace(/^- (.+)$/gm, "<li>$1</li>");
  html = html.replace(/(?:<li(?:\s+class="sub-li")?>[\s\S]*?<\/li>\s*)+/g,
    match => `<ul>${match.trim()}</ul>`);

  // Les tableaux deviennent des fiches empilées : aucune barre verticale ni
  // ligne Markdown brute ne doit apparaître, même sur un petit écran.
  html = html.replace(/(^|\n)((?:\|[^\n]*\|\r?\n?){3,})/g, (whole, prefix, table) => {
    const rows = table.trim().split(/\r?\n/).map(line =>
      line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(cell => cell.trim())
    );
    if (rows.length < 3 || !rows[1].every(cell => /^:?-{3,}:?$/.test(cell))) return whole;
    const headers = rows[0];
    const visible = headers.map((header, index) => ({ header, index }))
      .filter(item => !/^(?:statut|statut dans le corpus|validation|source)$/i.test(item.header));
    const cards = rows.slice(2).filter(row => row.some(Boolean)).map(row => {
      const fields = visible.map(({header,index}) => {
        const value = row[index] || "";
        return value ? `<div class="learning-table-field"><span class="learning-table-label">${header}</span><span class="learning-table-value">${value}</span></div>` : "";
      }).join("");
      return `<article class="learning-table-card">${fields}</article>`;
    }).join("");
    return `${prefix}<div class="learning-table-cards">${cards}</div>\n`;
  });

  const rendered = html.split(/\n\n+/).map(block => {
    block = block.trim();
    if (!block) return "";
    if (block.startsWith("<ul>") || block.startsWith("<ol>") || block.startsWith("<pre>")
      || block.startsWith("<h3 ") || block.startsWith("<h4 ")
      || block.startsWith('<div class="soninke-pair"')
      || block.startsWith('<div class="learning-table-cards"') || block === "<hr>") return block;
    return `<p>${block.replace(/\n/g, "<br>")}</p>`;
  }).join("\n");
  return `<article class="${isLesson ? "lesson-card" : "learning-card"}" aria-label="Réponse pédagogique">${rendered}</article>`;
}

// ── Rendu de la conversation (avec actions audio toujours visibles sur mobile & desktop) ──
// Texte brut lisible d'une réponse (pour la copie et la lecture).
function plainTextOf(content) {
  return String(content || "")
    .replace(/\{\{pair:([^|}]+)\|([^|}]*)\|?([^|}]*)\}\}/g, "$1 → $2")
    .replace(/\{\{audio:([^}]+)\}\}/g, "$1")
    .replace(/[*_`#>]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Formes soninké d'un message, avec leur traduction (pour les favoris).
function pairItemsOf(content) {
  const items = [];
  const seen = new Set();
  for (const match of String(content || "").matchAll(/\{\{pair:([^|}]+)\|([^|}]*)\|?([^|}]*)\}\}/g)) {
    const snk = match[1].trim();
    const fr = match[2].trim();
    const type = (match[3] || "").trim();
    const key = `${normalizeWord(snk)}|${normalizeWord(fr)}`;
    if (!snk || seen.has(key)) continue;
    seen.add(key);
    items.push({ snk, fr, type: ["mot", "phrase", "expression"].includes(type) ? type : (snk.split(/\s+/).length > 1 ? "phrase" : "mot") });
  }
  return items;
}

function renderMessages() {
  const conv = getConversation(state.activeConversationId);
  const messagesArea = $("#messages-area");
  const welcomeScreen = $("#welcome-screen");

  if (!conv || conv.messages.length === 0) {
    messagesArea.classList.remove("has-messages");
    messagesArea.innerHTML = "";
    welcomeScreen.style.display = "flex";
    return;
  }

  welcomeScreen.style.display = "none";
  messagesArea.classList.add("has-messages");

  let html = "";
  conv.messages.forEach((msg, idx) => {
    if (msg.role === "user") {
      const note = msg.voiceNoteUrl && msg.voiceNoteUrl.startsWith("blob:")
        ? `<audio class="voice-note-player" controls src="${esc(msg.voiceNoteUrl)}"></audio>`
        : "";
      html += `<div class="message message-user">
        <div class="message-content">${esc(msg.content)}${note}</div>
      </div>`;
    } else {
      const cleanCopy = esc(plainTextOf(msg.content));
      const pairItems = pairItemsOf(msg.content);
      const favAll = pairItems.length
        ? `<button type="button" class="msg-action-btn" data-fav-msg-index="${idx}" title="Enregistrer les formes soninké de cette réponse dans les favoris" aria-label="Enregistrer dans les favoris">
            ${ICONS.star}<span>Favori</span>
          </button>`
        : "";
      html += `<div class="message message-assistant">
        <div class="message-avatar" aria-hidden="true">S</div>
        <div class="message-body">
          <div class="message-text">${renderMarkdown(msg.content)}</div>
          <div class="message-actions">
            ${soninkeForms(msg.content).length ? `<button type="button" class="msg-action-btn" data-speak-soninke-index="${idx}" title="Écouter le soninké de cette réponse" aria-label="Écouter le soninké">
              ${ICONS.speakerLarge}<span>Écouter</span>
            </button>` : ""}
            <button type="button" class="msg-action-btn" data-explain-index="${idx}" title="Traduire les formes soninké en français" aria-label="Comprendre en français">
              ${ICONS.translate}<span>Français</span>
            </button>
            ${favAll}
            <button type="button" class="msg-action-btn" data-copy="${cleanCopy}" title="Copier la réponse" aria-label="Copier la réponse">
              ${ICONS.copy}<span>Copier</span>
            </button>
          </div>
        </div>
      </div>`;
    }
  });

  messagesArea.innerHTML = html;
  syncFavoriteButtons();
  scrollToBottom();
}

// Met à jour l'état visuel des étoiles de favoris.
function syncFavoriteButtons() {
  document.querySelectorAll("[data-fav-snk]").forEach((btn) => {
    const active = isFavorite(btn.dataset.favSnk, btn.dataset.favFr);
    btn.classList.toggle("is-favorite", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
    btn.setAttribute("aria-label", `${active ? "Retirer des favoris" : "Ajouter aux favoris"}: ${btn.dataset.favSnk}`);
    btn.innerHTML = active ? ICONS.starFilled : ICONS.star;
  });
  document.querySelectorAll("[data-fav-msg-index]").forEach((btn) => {
    const conv = getConversation(state.activeConversationId);
    const msg = conv && conv.messages[Number(btn.dataset.favMsgIndex)];
    if (!msg) return;
    const items = pairItemsOf(msg.content);
    const allSaved = items.length > 0 && items.every((item) => isFavorite(item.snk, item.fr));
    btn.classList.toggle("is-favorite", allSaved);
  });
}

function scrollToBottom() {
  const container = $("#chat-container");
  if (!container) return;
  requestAnimationFrame(() => {
    container.scrollTop = container.scrollHeight;
  });
}

function showTypingIndicator() {
  removeTypingIndicator();
  const messagesArea = $("#messages-area");
  const indicator = document.createElement("div");
  indicator.className = "message message-assistant";
  indicator.id = "typing-indicator";
  indicator.innerHTML = `
    <div class="message-avatar">S</div>
    <div class="message-body">
      <div class="typing-indicator">
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
      </div>
    </div>
  `;
  messagesArea.appendChild(indicator);
  scrollToBottom();
}

function removeTypingIndicator() {
  const indicator = $("#typing-indicator");
  if (indicator) indicator.remove();
}

// ── Finalisation immédiate d'un flux en cours (permet d'envoyer à TOUT moment sans blocage) ──
function flushActiveStream() {
  if (!state.activeStream) return;
  const s = state.activeStream;
  state.activeStream = null;
  clearTimeout(s.timer);
  removeTypingIndicator();
  if (s.conv) {
    if (s.messageCreated && s.conv.messages.length > 0 && s.conv.messages[s.conv.messages.length - 1].role === "assistant") {
      s.conv.messages[s.conv.messages.length - 1].content = s.fullText;
    } else {
      s.conv.messages.push({ role: "assistant", content: s.fullText });
    }
    s.conv.updatedAt = Date.now();
    saveConversations();
  }
  state.isGenerating = false;
  updateSendButton();
  renderMessages();
}

// ── Streaming fluide + lecture vocale automatique ──
function streamMessage(conv, fullText, shouldSpeak = false) {
  const messagesArea = $("#messages-area");
  const lastMsg = messagesArea.querySelector(".message-assistant:last-child .message-text");
  const streamSession = { conv, fullText, messageCreated: true, timer: null };
  state.activeStream = streamSession;

  if (!lastMsg) {
    conv.messages[conv.messages.length - 1].content = fullText;
    conv.updatedAt = Date.now();
    saveConversations();
    state.activeStream = null;
    state.isGenerating = false;
    updateSendButton();
    renderMessages();
    if (shouldSpeak || state.voiceReplies) speakResponse(fullText);
    return;
  }

  // Démarrer la réponse vocale en direct dès l'affichage (instantané et compatible iOS/mobile !)
  if (shouldSpeak || state.voiceReplies) {
    speakResponse(fullText);
  }

  let index = 0;
  const chunkSize = Math.max(12, Math.ceil(fullText.length / 24));
  const frameDelay = 10;

  function typeNext() {
    if (state.activeStream !== streamSession) return;
    if (index >= fullText.length) {
      conv.messages[conv.messages.length - 1].content = fullText;
      conv.updatedAt = Date.now();
      saveConversations();
      state.activeStream = null;
      state.isGenerating = false;
      updateSendButton();
      renderMessages();
      return;
    }

    index = Math.min(index + chunkSize, fullText.length);
    lastMsg.innerHTML = renderMarkdown(fullText.slice(0, index));
    scrollToBottom();
    streamSession.timer = setTimeout(typeNext, frameDelay);
  }

  typeNext();
}

// ── Couche conversationnelle : API distante + contexte lexical local ──
const CHAT_STOP_WORDS = new Set([
  "alors","avec","avoir","avez","bien","bonjour","comment","dans","depuis","des","donc",
  "elle","elles","est","faire","fait","français","francaise","ici","il","ils","je","la","le",
  "les","leur","leurs","lui","mais","me","mes","moi","mon","ne","nos","notre","nous","on",
  "ou","où","par","pas","peut","plus","pour","pourquoi","quand","que","quel","quelle",
  "quelles","quels","qui","quoi","sa","sans","se","ses","son","sont","sur","ta","te","tes",
  "toi","ton","tous","tout","tu","un","une","vos","votre","vous","y","a","au","aux","ce",
  "ces","cet","cette","de","du","en","et","eux"
]);

function chatTokens(value) {
  return normalizeWord(String(value || ""))
    .split(/[^a-z0-9àâçéèêëîïôûùüÿñæœ'-]+/i)
    .map((token) => token.trim())
    .filter((token) => token.length > 2 && !CHAT_STOP_WORDS.has(token));
}

function inferConversationalMode(message) {
  if (!String(message || "").trim()) return null;
  const text = normalizeWord(message);
  if (!text) return null;
  if (/\b(histoire|culture|tradition|traditions|empire|royaume|peuple soninke|origine des soninke|origine du peuple|heritage|patrimoine|genealogie|chronologie)\b/.test(text)) {
    return "culture_history";
  }
  if (/\b(explique|expliquer|explique-moi|pourquoi|comment fonctionne|difference entre|grammaire|conjugaison|definition|definis|signifie|signification|analyse|resume|compare|comparer|apprends-moi|apprendre)\b/.test(text)) {
    return "general";
  }
  // Les demandes explicites de traduction/phrase doivent passer par la recherche
  // corpus-first (phrases, exemples, lexique et audios liés) avant toute génération.
  if (/\b(traduis|traduire|traduction|traduisez|comment dit-on|comment on dit|comment dire|en soninke|phrase en soninke|phrase soninke|fais une phrase|former une phrase|conjugue|conjuguer|mets en soninke)\b/.test(text)) {
    return "translation_vocabulary";
  }
  // Toute question non vide passe par le mode conversationnel afin que les
  // demandes libres et les recherches d'un seul mot puissent aussi exploiter
  // le contexte lexical récupéré ci-dessous. Les intentions explicites restent
  // spécialisées par les règles précédentes.
  return "general";
}

function flattenValidatedReferenceCorpus(corpus) {
  if (!corpus || corpus.metadata?.status !== "validated_by_corpus_owner") return [];
  const records = [];
  const add = (type, soninke, french, notes = "", extra = {}) => {
    const form = String(soninke || "").trim();
    const gloss = String(french || "").trim();
    // Les expressions et entrées lexicales validées sans glose restent
    // consultables comme attestations brutes ; aucune traduction n'est déduite
    // du paradigme ou des notes.
    const mayRemainUntranslated = type === "expression" || type.startsWith("lexique-");
    if (!form || (!gloss && !mayRemainUntranslated)) return;
    records.push({
      id: "reference-" + type + "-" + records.length,
      type,
      soninke: form,
      french: gloss,
      translationMissing: !gloss,
      notes: String(notes || "").trim(),
      ...extra
    });
  };
  for (const item of corpus.proverbs || []) add("proverbe", item.soninke, item.french, item.explanation || "");
  for (const item of corpus.expressions || []) add(
    "expression",
    item.soninke,
    item.french || "",
    item.note || "",
    { continuation: String(item.continuation || "").trim() }
  );
  for (const item of corpus.vocabulary || []) add("vocabulaire", item.soninke, item.french);
  const greetings = corpus.greetings || {};
  for (const group of ["singular", "plural", "irregular_questions", "irregular_responses"]) {
    for (const item of greetings[group] || []) add("salutation", item.soninke, item.french, group);
  }
  const conjugation = corpus.conjugation || {};
  for (const section of [conjugation.past, conjugation.present_and_near_future]) {
    for (const item of section?.forms || []) add("conjugaison", item.soninke, item.french, section.label || "");
  }
  for (const item of corpus.lexicon_k || []) add("lexique-K", item.soninke, item.french, item.paradigm || "", { letter: "K" });
  for (const letter of ["m", "n", "ny", "o", "p", "t", "u", "w"]) {
    for (const item of corpus["lexicon_" + letter] || []) add("lexique-" + letter.toUpperCase(), item.soninke, item.french, item.paradigm || "", { letter: letter.toUpperCase() });
  }
  return records;
}

function buildLocalCorpusContext(query) {
  const rawQuery = String(query || "").trim();
  // Retire l'enveloppe de commande pour comparer l'expression demandée au corpus.
  const quotedQuery = rawQuery.match(/[«“"]([^»”"]+)[»”"]/u);
  const searchQuery = String(quotedQuery ? quotedQuery[1] : rawQuery
    .replace(/^(?:traduis?|traduire|traduction|traduisez|comment dit[- ]on|comment on dit|comment dire|que signifie)\s+/i, "")
    .replace(/\s+en\s+sonink[ée]\s*[?.!…]*$/i, ""))
    .replace(/^[«“”"']+|[»“”"']+$/g, "")
    .trim();
  const normalizedQuery = normalizeWord(searchQuery).replace(/[?.!…]+$/, "").trim();
  // Rapproche seulement des flexions françaises régulières très courantes.
  // Cette normalisation sert au rappel, jamais à modifier les formes affichées.
  const frenchSearchTokenForms = (value) => {
    const rawToken = normalizeWord(value || "");
    // Détacher les élisions françaises (« l'enfant », « d'accord ») pour
    // retrouver le lemme lexical sans perdre la requête originale.
    const token = rawToken.replace(/^(?:[ldjnmtsquc])'/i, "");
    const forms = new Set([rawToken, token].filter(Boolean));
    // Participes passés irréguliers français : les rattacher au lemme
    // uniquement pour le rappel lexical (ex. « mordu » → « mordre »).
    // Les formes affichées et les statuts du corpus restent inchangés.
    const irregularFrenchLemmas = {
      mordu: ["mordre"], mordue: ["mordre"], mordus: ["mordre"], mordues: ["mordre"],
    };
    for (const lemma of irregularFrenchLemmas[token] || []) {
      forms.add(lemma);
      forms.add(lemma.replace(/re$/, ""));
    }
    if (token.length < 5) return forms;
    if (token.endsWith("s")) forms.add(token.slice(0, -1));
    for (const suffix of ["aient", "ement", "ations", "ation", "ées", "ée", "és", "ent", "ons", "ez", "ais", "ait", "er", "ir", "re", "es", "e"]) {
      if (token.endsWith(suffix) && token.length - suffix.length >= 3) {
        forms.add(token.slice(0, -suffix.length));
      }
    }
    return forms;
  };
  const frenchTokensMatch = (left, right) => {
    const leftForms = frenchSearchTokenForms(left);
    return [...frenchSearchTokenForms(right)].some((form) => leftForms.has(form));
  };
  // Cette clé conserve les diacritiques (dont les marques de ton) tout en
  // appliquant les équivalences orthographiques déjà documentées dans le projet.
  // La graphie source n'est jamais réécrite dans les résultats.
  const normalizeSoninkeSearchKey = (value) => normalizeLexicalKey(value || "")
    .replace(/kh/g, "x")
    .replace(/ɲ/g, "ny")
    .replace(/ŋ/g, "ng")
    .replace(/gn/g, "ny")
    .replace(/tch/g, "c")
    .replace(/dj/g, "j")
    .replace(/ou/g, "u")
    .replace(/gu(?=[ei])/g, "g")
    .replace(/'/g, "");
  const hasToneDiacritic = /[\u0300\u0301\u0302\u0304\u030c]/u.test(rawQuery.normalize("NFD"));
  const normalizedQueryForLanguageCheck = normalizeWord(rawQuery);
  const hasFrenchRequestContext = /\b(traduis|traduire|traduction|en francais|en soninke|comment dit|comment dire|signifie|definition)\b/u.test(normalizedQueryForLanguageCheck);
  const hasFrenchFunctionWords = /\b(le|la|les|un|une|des|du|de|et|en|je|tu|il|elle|nous|vous|que|qui|est|as|ont|pour|avec)\b/u.test(normalizedQueryForLanguageCheck);
  // Un accent français dans une phrase française ne doit pas être interprété
  // comme une marque tonale soninkée.
  const hasExplicitTone = hasToneDiacritic && !hasFrenchRequestContext && !hasFrenchFunctionWords;
  const normalizedSoninkeQuery = normalizeSoninkeSearchKey(rawQuery).replace(/[?.!…]+$/, "").trim();
  const orderedFrenchTokens = chatTokens(searchQuery)
    .map((token) => normalizeWord(token))
    .filter((token) => token.length > 1);
  const tokens = [...new Set(orderedFrenchTokens)];
  // Ne pas utiliser chatTokens ici : il élimine les mots de 1–2 caractères
  // et retire les diacritiques qui peuvent porter une distinction tonale.
  // Les pronoms soninkés autonomes A, I et O sont des formes d'un seul caractère.
  // On ne les active seuls que pour une requête exacte, ou dans une séquence qui
  // contient une autre forme soninkée connue, afin d'éviter le faux positif
  // français « a mangé ».
  const rawSoninkeTokens = normalizedSoninkeQuery
    .split(/[^\p{L}\p{M}\d'-]+/u).map((t) => t.trim()).filter(Boolean);
  const shortSoninkeForms = new Set(["a", "i", "o"]);
  const cachedIndexes = (state.attestationIndexes &&
    state.attestationIndexes.entriesLength === state.entries.length &&
    state.attestationIndexes.samplesLength === state.samples.length &&
    state.attestationIndexes.audioLength === (state.audioList || []).length &&
    state.attestationIndexes.referenceLength === (state.referenceCorpusRecords || []).length)
    ? state.attestationIndexes : null;
  const knownSoninkeTokens = cachedIndexes?.knownSoninkeTokens || new Set([
    ...state.entries.flatMap((entry) => [entry.soninke, entry.variantes]),
    ...state.samples.map((sample) => sample.soninke),
    ...PHRASEBOOK.flatMap((phrase) => [phrase.snk, ...(phrase.alt || [])]),
    ...(state.referenceCorpusRecords || []).flatMap((record) => [record.soninke, record.continuation || ""]),
    ...(state.audioList || []).map((audio) => audio.text)
  ].filter(Boolean).flatMap((value) =>
    String(value).split(/[;,|\n]+/).map((part) =>
      normalizeSoninkeSearchKey(part).split(/[^\p{L}\p{M}\d'-]+/u).filter(Boolean)
    ).flat()
  ));
  const hasKnownLongSoninkeToken = rawSoninkeTokens.some((token) =>
    token.length > 1 && knownSoninkeTokens.has(token)
  );
  const allowShortSoninkeForms = rawSoninkeTokens.length === 1 &&
    shortSoninkeForms.has(rawSoninkeTokens[0]) ||
    (rawSoninkeTokens.length > 1 &&
      (rawSoninkeTokens.every((token) => shortSoninkeForms.has(token)) || hasKnownLongSoninkeToken));
  const soninkeTokens = [...new Set(rawSoninkeTokens.filter((token) => {
    const isShortSoninkeForm = shortSoninkeForms.has(token);
    return (token.length > 1 || (isShortSoninkeForm && allowShortSoninkeForms)) &&
      (!CHAT_STOP_WORDS.has(normalizeWord(token)) || (isShortSoninkeForm && allowShortSoninkeForms));
  }))];
  // Dans une question française, une marque tonale portée par un mot soninké
  // connu reste significative. Ne pas confondre « que signifie kàri ? » avec
  // une recherche non tonalisée qui pourrait aussi remonter « kári ».
  const explicitlyTonedSoninkeTokens = new Set(soninkeTokens.filter((token) =>
    hasExplicitToneMark(token) && knownSoninkeTokens.has(normalizeSoninkeSearchKey(token))
  ));
  const grammarKey = (value) => String(value || "").normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("fr").trim();
  const grammarNormalizedQuery = grammarKey(rawQuery);
  const grammarQueryTerms = new Set(rawQuery.split(/[^\p{L}\p{M}]+/u).map(grammarKey).filter(Boolean));

  // Les mots français fréquents ou ambigus ne déclenchent pas seuls une règle.
  // Ils ne sont réintroduits qu'avec une formulation grammaticale explicite.
  const broadGrammarTerms = ["je", "tu", "il", "elle", "nous", "vous", "ils", "elles", "personne", "temps", "present", "action", "cours", "sujet", "avenir", "commence", "commencent", "commencer", "commencé", "commencement", "demarre", "demarrer"];
  for (const term of broadGrammarTerms) grammarQueryTerms.delete(term);

  const pronounTokens = ["je", "tu", "il", "elle", "nous", "vous", "ils", "elles"];
  const pronounListPattern = new RegExp("\\b(?:" + pronounTokens.join("|") + ")\\b(?:[\\s,;]+(?:et\\s+)?\\b(?:" + pronounTokens.join("|") + ")\\b)", "u");
  if (/\bpronoms?\b/u.test(grammarNormalizedQuery) || pronounListPattern.test(grammarNormalizedQuery)) {
    grammarQueryTerms.add("pronom");
    grammarQueryTerms.add("pronoms");
  }

  if (/\b(au present|temps present|present progressif)\b/u.test(grammarNormalizedQuery)) grammarQueryTerms.add("present");

  if (/\b(action en cours|en train de|progressif|progressive)\b/u.test(grammarNormalizedQuery)) {
    grammarQueryTerms.add("action");
    grammarQueryTerms.add("cours");
    grammarQueryTerms.add("progressif");
  }
  if (!tokens.length && !soninkeTokens.length && !grammarQueryTerms.size) return { context: "", sources: [] };

  // Les variantes documentées élargissent le rappel sans écraser la forme originale.
  const wordSet = (value) => new Set(normalizeWord(value || "")
    .split(/[^\p{L}\p{M}\d]+/u).filter(Boolean)
    .flatMap((token) => [...frenchSearchTokenForms(token)]));
  const soninkeWordSet = (value) => new Set(normalizeSoninkeSearchKey(value || "").split(/[^\p{L}\p{M}\d'-]+/u).filter(Boolean));
  const soninkeLooseWordSet = (value) => new Set(normalizeSoninkeOrtho(value || "").split(/[^\p{L}\p{M}\d]+/u).filter(Boolean));
  const frenchEntryValues = (entry) => [
    entry.francais,
    entry.definition,
    entry.synonymes_fr,
  ].flatMap((value) => Array.isArray(value) ? value : String(value || "").split(/[;,|\n]+/))
    .map((value) => String(value || "").trim()).filter(Boolean);
  const exactFrench = (value) => normalizeWord(value || "").replace(/[?.!…]+$/, "").trim() === normalizedQuery;
  const soninkeForms = (values) => values.flatMap((value) =>
    String(value || "").split(/[;,|\n]+/).map((part) => part.trim()).filter(Boolean)
  );
  const exactSoninke = (values) => soninkeForms(values).some((form) => {
    const formKey = normalizeSoninkeSearchKey(form).replace(/[?.!…]+$/, "").trim();
    if (formKey === normalizedSoninkeQuery) return true;
    // Une requête sans marque tonale peut retrouver les formes tonalisées ;
    // si le locuteur saisit explicitement un ton, aucune fusion tonale n'est faite.
    return !hasExplicitTone &&
      normalizeSoninkeOrtho(form).replace(/[?.!…]+$/, "").trim() ===
      normalizeSoninkeOrtho(rawQuery).replace(/[?.!…]+$/, "").trim();
  });
  const soninkeExactScore = (values) => {
    const forms = soninkeForms(values);
    if (forms.some((form) =>
      normalizeSoninkeSearchKey(form).replace(/[?.!…]+$/, "").trim() === normalizedSoninkeQuery
    )) return 1300;
    return !hasExplicitTone && exactSoninke(forms) ? 300 : 0;
  };
  const scoreText = (frenchValues, soninkeValues = []) => {
    const frenchWords = new Set(frenchValues.flatMap((value) => [...wordSet(value)]));
    const soninkeWords = new Set(soninkeValues.flatMap((value) => [...soninkeWordSet(value)]));
    const soninkeLooseWords = new Set(soninkeValues.flatMap((value) => [...soninkeLooseWordSet(value)]));
    // Un recouvrement lexical seul ne distingue pas deux expressions qui
    // partagent des mots éloignés. Un bonus de séquence récompense les champs
    // français où les mots utiles de la requête apparaissent dans le même ordre.
    const hasOrderedFrenchPhrase = orderedFrenchTokens.length > 1 && frenchValues.some((value) => {
      const fieldTokens = chatTokens(value).map((token) => normalizeWord(token));
      if (fieldTokens.length < orderedFrenchTokens.length) return false;
      for (let start = 0; start <= fieldTokens.length - orderedFrenchTokens.length; start += 1) {
        if (orderedFrenchTokens.every((token, offset) => frenchTokensMatch(fieldTokens[start + offset], token))) return true;
      }
      return false;
    });
    let score = hasOrderedFrenchPhrase ? 8 : 0;
    let covered = 0;
    for (const token of tokens) {
      if ([...frenchSearchTokenForms(token)].some((form) => frenchWords.has(form))) {
        score += 4;
        covered += 1;
      } else if (token.length >= 4 && [...frenchWords].some((word) =>
        word.length >= 4 && (word.startsWith(token) || token.startsWith(word))
      )) {
        score += 1;
      }
    }
    for (const token of soninkeTokens) {
      if (soninkeWords.has(token)) {
        score += 4;
        if (!tokens.includes(token)) covered += 1;
      } else if (!hasExplicitTone && !explicitlyTonedSoninkeTokens.has(token) &&
        soninkeLooseWords.has(normalizeSoninkeOrtho(token))) {
        score += 2;
        if (!tokens.includes(token)) covered += 1;
      }
    }
    const querySize = Math.max(tokens.length, soninkeTokens.length);
    if (querySize > 1 && covered === querySize) score += 3;
    return score;
  };

  const phraseMatches = PHRASEBOOK.map((phrase) => {
    const soninkeValues = [phrase.snk, ...(phrase.alt || [])];
    return {
      phrase,
      score: (exactFrench(phrase.fr) || (phrase.alt || []).some(exactFrench) ? 1200 : 0) +
        soninkeExactScore(soninkeValues) +
        // Les notes documentent la provenance et le statut ; elles ne sont pas
        // des traductions ni des champs sémantiques pour le rappel utilisateur.
        scoreText([phrase.fr, ...(phrase.alt || [])], soninkeValues)
    };
  }).filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score).slice(0, 8);

  const sampleMatches = state.samples.map((sample) => ({
    sample,
    score: (exactFrench(sample.french) ? 1200 : 0) +
      soninkeExactScore([sample.soninke]) +
      scoreText([sample.french], [sample.soninke])
  })).filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score).slice(0, 10);

  // Candidats via indexes inversés (français + soninké + préfixes longs) :
  // le score fin reste inchangé, mais on ne note plus les 7 400 entrées.
  let candidateEntries = state.entries;
  if (cachedIndexes?.entriesByFrenchToken && cachedIndexes?.entriesBySoninkeToken) {
    const candidateSet = new Set();
    const addCandidates = (entries) => { for (const entry of entries || []) candidateSet.add(entry); };
    for (const token of tokens) {
      for (const form of frenchSearchTokenForms(token)) addCandidates(cachedIndexes.entriesByFrenchToken.get(form));
      if (token.length >= 4) {
        for (const vocabToken of cachedIndexes.frenchVocab || []) {
          if (vocabToken.length >= 4 && (vocabToken.startsWith(token) || token.startsWith(vocabToken))) {
            addCandidates(cachedIndexes.entriesByFrenchToken.get(vocabToken));
          }
        }
      }
    }
    for (const token of soninkeTokens) {
      addCandidates(cachedIndexes.entriesBySoninkeToken.get(token));
      addCandidates(cachedIndexes.entriesBySoninkeOrthoToken.get(normalizeSoninkeOrtho(token)));
      if (token.length >= 4) {
        for (const vocabToken of cachedIndexes.soninkeVocab || []) {
          if (vocabToken.length >= 4 && (vocabToken.startsWith(token) || token.startsWith(vocabToken))) {
            addCandidates(cachedIndexes.entriesBySoninkeToken.get(vocabToken));
          }
        }
      }
    }
    candidateEntries = [...candidateSet];
  }
  const scoredEntries = candidateEntries.map((entry) => {
    const soninkeValues = [entry.soninke, entry.variantes];
    return {
      entry,
      score: (exactFrench(entry.francais) ? 1200 : 0) +
        soninkeExactScore(soninkeValues) +
        // exemple_original contient souvent des notes de provenance/import,
        // pas un sens lexical : il ne doit pas déclencher une recherche sémantique.
        scoreText(frenchEntryValues(entry), soninkeValues)
    };
  }).filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  // Rappel équilibré : une phrase peut contenir plusieurs mots utiles.
  // Le top 24 global peut évincer un nom simple (ex. « enfant ») au profit
  // d'entrées qui recouvrent plusieurs mots fréquents. Réserver au moins la
  // meilleure correspondance lexicale de chaque terme français significatif.
  const scoredEntryByEntry = new Map(scoredEntries.map((item) => [item.entry, item]));
  const selectedEntryMatches = new Map(
    scoredEntries.slice(0, 24).map((item) => [item.entry, item])
  );
  for (const token of tokens) {
    const tokenForms = frenchSearchTokenForms(token);
    const tokenMatches = cachedIndexes?.entriesByFrenchToken
      ? [...new Set([...tokenForms].flatMap((form) => cachedIndexes.entriesByFrenchToken.get(form) || []))]
      : state.entries.filter((entry) =>
          frenchEntryValues(entry).some((value) =>
            [...wordSet(value)].some((word) => tokenForms.has(word))
          )
        );
    if (!tokenMatches.length) continue;
    // Réserver plusieurs formes distinctes pour un même sens français :
    // un verbe peut avoir plusieurs entrées documentaires non fusionnées
    // (ex. qinyi, xiɲindi et xiɲi pour « mordre »). Ne pas en choisir une seule.
    const bestMatches = tokenMatches
      .map((entry) => scoredEntryByEntry.get(entry) || {
        entry,
        score: scoreText(frenchEntryValues(entry), [entry.soninke, entry.variantes])
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
    for (const match of bestMatches) {
      if (!selectedEntryMatches.has(match.entry)) {
        selectedEntryMatches.set(match.entry, match);
      }
    }
  }
  // La marge supplémentaire permet de conserver les réservations par terme
  // sans faire disparaître les formes moins fréquentes en fin de sélection.
  const entryMatches = [...selectedEntryMatches.values()]
    .sort((a, b) => b.score - a.score).slice(0, 48);

  const referenceMatches = (state.referenceCorpusRecords || []).map((record) => {
    const soninkeValues = [record.soninke, record.continuation || ""];
    const hasNoTranslation = record.translationMissing || !record.french;
    return {
      record,
      score: hasNoTranslation
        // Une entrée sans glose ne correspond qu'à sa forme source,
        // jamais aux mots de son paradigme ou de ses notes.
        ? soninkeExactScore(soninkeValues)
        : (exactFrench(record.french) ? 1200 : 0) +
          soninkeExactScore(soninkeValues) +
          // Seules les explications de proverbes sont des champs sémantiques ; les autres notes restent exclues.
          scoreText(
            record.type === "proverbe" ? [record.french, record.notes] : [record.french],
            soninkeValues
          )
    };
  }).filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score).slice(0, 18);

  const lines = [];
  const sources = [];
  for (const { record, score } of referenceMatches) {
    if (record.translationMissing || !record.french) {
      // Stable corpus contract: EXPRESSION ATTESTÉE — TRADUCTION NON FOURNIE.
      const legacyExpressionLabel = "EXPRESSION ATTESTÉE";
      const attestationLabel = record.type === "expression"
        ? legacyExpressionLabel + " — TRADUCTION NON FOURNIE"
        : record.type.toUpperCase() + " ATTESTÉ — TRADUCTION NON FOURNIE";
      lines.push(attestationLabel + " | Forme soninké conservée: " + record.soninke +
        (record.continuation ? " | Suite transmise: " + record.continuation : "") +
        (record.type.startsWith("lexique-") && record.notes ? " | Paradigme: " + record.notes : "") +
        " | Score: " + score + " | Validation: confirmée dans le corpus, sens non renseigné");
      sources.push({ type: record.type, id: record.id, label: record.soninke + (record.continuation ? " — " + record.continuation : ""), status: "forme validée ; traduction non fournie" });
      continue;
    }
    lines.push(record.type.toUpperCase() + " | Soninké: " + record.soninke +
      " | Français: " + record.french + " | Score: " + score +
      (record.type === "proverbe" && record.notes ? " | Explication: " + record.notes : "") +
      (record.type === "conjugaison" && record.notes ? " | Temps: " + record.notes : "") +
      (record.type.startsWith("lexique-") && record.notes ? " | Paradigme: " + record.notes : "") +
      " | Validation: confirmée dans le corpus");
    sources.push({ type: record.type, id: record.id, label: record.soninke + " — " + record.french, status: "validé par le référent" });
  }
  for (const { sample, score } of sampleMatches) {
    const rawSampleStatus = String(sample.project_status || sample.status || "");
    const sampleValidation = /valide_par_referent|validated_by_referent/i.test(rawSampleStatus)
      ? "validé par le référent"
      : isSamplePending(sample) ? "à vérifier" : "statut conservé";
    lines.push("PHRASE/EXEMPLE | Soninké: " + (sample.soninke || "") +
      " | Français: " + (sample.french || "") + " | Score de recherche: " + score +
      " | Validation: " + sampleValidation);
    sources.push({ type: "exemple", id: String(sample.id || ""), label: (sample.soninke || "") + " — " + (sample.french || ""), status: sample.project_status || "non renseigné" });
  }
  for (const { phrase, score } of phraseMatches) {
    lines.push("PHRASEBOOK | Soninké: " + phrase.snk + " | Français: " + phrase.fr +
      " | Score de recherche: " + score + " | Variantes: " + ((phrase.alt || []).join(", ") || "aucune indiquée") +
      " | Validation: " + (isPhrasebookPending(phrase) ? "à vérifier" : "statut conservé"));
    sources.push({ type: "phrasebook", label: phrase.snk + " — " + phrase.fr, status: "source locale; statut selon note" });
  }
  // L'audio sert à vérifier la prononciation d'une forme retrouvée, jamais à
  // déduire sa traduction ni à valider automatiquement la phrase entière.
  const audioMatches = (state.audioList || []).map((audio) => ({
    audio,
    score: (exactFrench(audio.francais) ? 1200 : 0) +
      soninkeExactScore([audio.text]) +
      scoreText([audio.francais], [audio.text])
  })).filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score).slice(0, 8);
  for (const { audio, score } of audioMatches) {
    lines.push("AUDIO LIÉ À UNE FORME | Soninké: " + audio.text +
      " | Français associé (à vérifier selon le statut): " + (audio.francais || "non renseigné") +
      " | Type: " + (audio.kind || (audio.generated ? "généré" : "non renseigné")) +
      " | Statut de prononciation: " + (audio.pronunciation_status || audio.validation_status || audio.status || "non renseigné") +
      " | Score de recherche: " + score +
      " | Règle: l'audio atteste seulement la prononciation, pas la traduction.");
    sources.push({ type: "audio", id: String(audio.id || ""), label: audio.text + (audio.francais ? " — " + audio.francais : ""), status: audio.pronunciation_status || audio.validation_status || audio.status || "non renseigné" });
  }
  for (const { entry, score } of entryMatches) {
    const rawEntryStatus = String(entry.statut || "");
    const normalizedEntryStatus = normalizeWord(rawEntryStatus);
    const status = normalizedEntryStatus.includes("valide_par_referent") ||
      normalizedEntryStatus.includes("valide par le referent") ||
      normalizedEntryStatus.includes("fourni_par_referent")
      ? "validé par le référent"
      : normalizedEntryStatus.startsWith("valide")
        ? "validé"
        : normalizedEntryStatus.includes("concilier")
          ? "à concilier"
          : normalizedEntryStatus.includes("clarifier")
            ? "à clarifier"
            : isEntryPending(entry) ? "à vérifier" : "statut conservé";
    lines.push("LEXIQUE | Soninké: " + entry.soninke + " | Français: " + entry.francais +
      " | Score de recherche: " + score + " | Validation: " + status +
      " | Catégorie: " + (entry.categorie || "non renseignée") +
      (entry.variantes ? " | Variantes: " + entry.variantes : "") +
      (entry.definition ? " | Définition (" + (entry.definitionStatut || "statut non renseigné") + "): " + entry.definition : "") +
      (entry.synonymes_fr ? " | Synonymes français attestés: " + (Array.isArray(entry.synonymes_fr) ? entry.synonymes_fr.join(", ") : entry.synonymes_fr) : ""));
    sources.push({ type: "lexique", id: String(entry.id || ""), label: entry.soninke + " — " + entry.francais, status });
  }

  const grammarMatches = (state.grammarRules || []).map((rule) => {
    const indexedTerms = new Set((rule.terms || []).map(grammarKey).filter(Boolean));
    const matched = [...grammarQueryTerms].filter((term) => indexedTerms.has(term) || [...indexedTerms].some((indexed) => term.length >= 5 && indexed.length >= 5 && (indexed.startsWith(term) || term.startsWith(indexed))));
    return { rule, score: matched.length, matched };
  }).filter((item) => item.score > 0).sort((a, b) => b.score - a.score || String(a.rule.id).localeCompare(String(b.rule.id))).slice(0, 4);
  const grammarLines = grammarMatches.map(({ rule, matched }) => "RÈGLE GRAMMATICALE INDEXÉE | " + rule.title +
    " | Statut de la règle : " + (rule.status || "non renseigné") +
    " | Provenance : " + (rule.provenance || "non renseignée") +
    " | Termes correspondants : " + matched.join(", ") + " | Règles : " + (rule.facts || []).slice(0, 8).join(" ") +
    ((rule.examples || []).length ? " | Exemples présents dans les données : " + rule.examples.slice(0, 6).join(" ; ") : ""));
  const grammarSources = grammarMatches.map(({ rule }) => ({
    type: "grammatical_rule",
    id: String(rule.id || ""),
    label: rule.title + " — " + (rule.status || "non renseigné"),
    status: rule.status || "non renseigné",
  }));
  return { context: [...grammarLines, ...lines].join("\n").slice(0, 24000), sources: [...grammarSources, ...sources].slice(0, 10) };
}

function getConversationalApiBase() {
  // GitHub Pages does not inject server environment variables into browser JS.
  return String(window.SONINKEGPT_API_BASE || "https://soninkegpt-voice-api.onrender.com").trim().replace(/\/$/, "");
}

function shouldUseConversationalApi(message) {
  return inferConversationalMode(message) !== null;
}

// English lookup is deliberately limited to explicit, validated English fields.
// Example sentences and dictionary-source excerpts are never treated as translations.
function buildEnglishLocalFallback(query) {
  const key = normalizeWord(String(query || "").trim());
  if (!key) return "";
  const splitValues = (value) => (Array.isArray(value) ? value : String(value || "").split(/[;,|\n]+/))
    .map((value) => String(value || "").trim()).filter(Boolean);
  const isExplicitlyValidatedEnglishGloss = (entry) => {
    const statuses = String(entry?.statut || "").toLocaleLowerCase("en")
      .split(/[;,|]+/).map((value) => value.trim()).filter(Boolean);
    const approved = new Set([
      "valide_par_referent_linguistique",
      "valide_par_referent",
      "validation_referent_utilisateur"
    ]);
    const pending = /(?:^|_)(?:a_verifier|candidate|pending|review|verify|clarif|draft|non_valide|invalide|refus|rejete)(?:_|$)/;
    return statuses.some((status) => approved.has(status)) &&
      !statuses.some((status) => pending.test(status));
  };
  const matches = state.entries.filter((entry) => {
    if (!isExplicitlyValidatedEnglishGloss(entry)) return false;
    const englishForms = [
      ...splitValues(entry.english),
      ...splitValues(entry.anglais),
      ...splitValues(entry.synonymes_en),
      ...splitValues(entry.synonyms_en),
      ...splitValues(entry.definition_en),
      ...splitValues(entry.gloss_en)
    ];
    return englishForms.some((form) => normalizeWord(form) === key);
  }).slice(0, 5);
  if (!matches.length) return "";
  const lines = matches.map((entry) => "- **" + entry.soninke + "** — " +
    [entry.english, entry.anglais, entry.definition_en, entry.gloss_en]
      .flatMap(splitValues).filter(Boolean).join("; "));
  return "**Validated English–Soninke matches from the local dictionary**\n" + lines.join("\n") +
    "\n\nOnly confirmed English fields are shown; example sentences are not used as translations.";
}
function buildTeachingCorpusQuery(conversation, fallbackQuery) {
  const priorMessages = (conversation?.messages || [])
    .slice(0, -1)
    .filter((item) => (item.role === "user" || item.role === "assistant") && String(item.content || "").trim())
    .slice(-10)
    .map((item) => String(item.content));
  const historyText = " " + normalizeWord(priorMessages.join(" "))
    .replace(/[^\p{L}\p{N}]+/gu, " ").replace(/\s+/g, " ").trim() + " ";
  const approvedStatuses = new Set([
    "valide_par_referent",
    "valide_par_referent_linguistique",
    "fourni_par_referent",
    "validation_referent_utilisateur"
  ]);
  const hasAlreadyAppeared = (value) => {
    const normalized = normalizeWord(value).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    if (!normalized || normalized.length < 3) return true;
    return historyText.includes(" " + normalized + " ");
  };
  const candidates = (Array.isArray(state.entries) ? state.entries : [])
    .filter((entry) => {
      const form = String(entry?.soninke || entry?.snk || "").trim();
      const french = String(entry?.francais || entry?.fr || "").trim();
      const statuses = String(entry?.statut || entry?.status || "")
        .toLocaleLowerCase("fr").split(/[;,|]/).map((value) => value.trim()).filter(Boolean);
      return form && french && statuses.length > 0 &&
        statuses.every((status) => approvedStatuses.has(status)) &&
        !hasAlreadyAppeared(form) && !hasAlreadyAppeared(french);
    });
  // Priorité aux notions élémentaires explicitement classées ; à difficulté
  // égale, l'ordre du lexique est conservé pour rester déterministe.
  const levelRank = (entry) => {
    const level = normalizeWord(entry?.niveauAcademie || entry?.niveau_academie || entry?.niveau || entry?.level || "");
    if (level === "debutant") return 0;
    if (level === "elementaire") return 1;
    if (level === "intermediaire") return 2;
    const category = normalizeWord(entry?.categorie || entry?.category || "").replace(/[\\s-]+/g, "_");
    if (/pronom|numeral|nombre|interjection|partie_du_corps|membre_|organe|salutation/.test(category)) return 0;
    if (/^nom$|^verbe$|^adjectif$|nom_propre|lexeme/.test(category)) return 1;
    return 2;
  };
  candidates.sort((a, b) => levelRank(a) - levelRank(b));
  return candidates.length ? String(candidates[0].soninke || candidates[0].snk).trim() : String(fallbackQuery || "");
}

function soninkeFormWordCache() {
  if (state._soninkeFormWordCache &&
      state._soninkeFormWordCacheLength === state.entries.length &&
      state._soninkeFormWordCacheSamplesLength === state.samples.length) {
    return state._soninkeFormWordCache;
  }
  const set = new Set();
  const addForm = (value) => {
    for (const part of String(value || "").split(/[;,|\n]+/)) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      set.add(normalizeWord(trimmed));
      for (const token of normalizeWord(trimmed).split(/[^\p{L}\p{M}\d'-]+/u).filter(Boolean)) set.add(token);
    }
  };
  for (const entry of state.entries || []) { addForm(entry.soninke); addForm(entry.variantes); }
  for (const sample of state.samples || []) addForm(sample.soninke);
  for (const phrase of PHRASEBOOK) {
    addForm(phrase.snk);
    for (const alt of phrase.alt || []) addForm(alt);
  }
  for (const record of state.referenceCorpusRecords || []) { addForm(record.soninke); addForm(record.continuation || ""); }
  state._soninkeFormWordCache = set;
  state._soninkeFormWordCacheLength = state.entries.length;
  state._soninkeFormWordCacheSamplesLength = state.samples.length;
  return set;
}

function attestedSoninkeSentenceKeySet() {
  const set = new Set();
  const add = (value) => {
    const key = normalizeLexicalKey(String(value || "")).replace(/[?.!…]+$/, "").trim();
    if (key.split(/\s+/).filter(Boolean).length > 1) set.add(key);
  };
  for (const phrase of PHRASEBOOK) {
    add(phrase.snk);
    for (const alt of phrase.alt || []) add(alt);
  }
  for (const sample of state.samples || []) add(sample.soninke);
  for (const record of state.referenceCorpusRecords || []) {
    add(record.soninke);
    if (record.continuation) add(record.soninke + " " + record.continuation);
  }
  for (const entry of state.entries || []) {
    if (!isEntryPending(entry)) add(entry.soninke);
  }
  if (state.lastLinguisticTrace?.sentence) add(state.lastLinguisticTrace.sentence);
  return set;
}

// Phase 2.1 — garde-fou des réponses distantes (client).
// Détection : formes balisées {{pair:...}}, citations entre guillemets (hors
// citations jugées françaises) et suites de jetons soninké-vraisemblables
// même sans guillemets ni balises. La détection passe par un squelette
// Unicode (NFKC + homoglyphes cyrilliques/grecs ramenés au latin ; ŋ/ñ/ɲ
// toutes casses) ; la validation compare la forme brute aux attestations par
// égalité exacte — jamais par sous-chaîne, jamais après conversion d'un
// homoglyphe en latin. En cas de doute, la forme distante est rejetée et le
// repli local est utilisé.
const REMOTE_GUARD_CONFUSABLES = new Map(Object.entries({
  "\u0430": "a", "\u0435": "e", "\u043e": "o", "\u0440": "p", "\u0441": "c", "\u0445": "x", "\u0443": "y",
  "\u0456": "i", "\u0458": "j", "\u0455": "s", "\u04bb": "h", "\u0501": "d", "\u050d": "g", "\u051b": "q",
  "\u051d": "w", "\u0475": "v", "\u043a": "k", "\u043c": "m", "\u043d": "h", "\u0442": "t", "\u0432": "b",
  "\u0410": "A", "\u0412": "B", "\u0415": "E", "\u041a": "K", "\u041c": "M", "\u041d": "H", "\u041e": "O",
  "\u0420": "P", "\u0421": "C", "\u0422": "T", "\u0423": "Y", "\u0425": "X",
  "\u03b1": "a", "\u03b5": "e", "\u03b9": "i", "\u03ba": "k", "\u03bd": "v", "\u03bf": "o", "\u03c1": "p",
  "\u03c4": "t", "\u03c5": "u", "\u03c7": "x", "\u03c9": "w",
  "\u0391": "A", "\u0395": "E", "\u0399": "I", "\u039a": "K", "\u039c": "M", "\u039d": "N", "\u039f": "O",
  "\u03a1": "P", "\u03a4": "T", "\u03a7": "X",
}));

const REMOTE_GUARD_FRENCH_TOKENS = new Set((
  "je tu il elle nous vous ils elles on le la les de des du un une est sont suis es ai as et ou mais que qui quoi dont " +
  "ce cet cette ces dans pour avec sans sur sous chez aux au en y a ne pas plus mon ton son notre votre mes tes ses leur leurs " +
  "se sa ma ta comment pourquoi quand tout tous toute toutes comme etre avoir fait faire dit dire soninke corpus lexique " +
  "forme formes phrase mots mot sens langue francais merci bonjour salut revoir oui bienvenue aurevoir"
).split(" "));

const REMOTE_GUARD_PARTICLE_TOKENS = new Set(["wa", "yi", "rini", "fayi", "da", "nta", "ndi", "ke", "su", "ga", "tan", "xa", "do"]);

function remoteGuardSkeleton(text) {
  return String(text || "")
    .normalize("NFKC")
    .replace(/[\u0370-\u03FF\u0400-\u052F]/g, (ch) => REMOTE_GUARD_CONFUSABLES.get(ch) || ch);
}

function remoteGuardFoldToken(token) {
  return String(token || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’‘]/g, "'")
    .trim()
    .toLocaleLowerCase("fr");
}

function remoteGuardHasStrongChar(skeletonText) {
  return /[ŋŊñÑɲƝ]/.test(String(skeletonText || ""));
}

function remoteGuardTokenPlausible(folded) {
  if (!folded || folded.length < 2) return false;
  if (REMOTE_GUARD_FRENCH_TOKENS.has(folded)) return false;
  const bare = folded.replace(/'/g, "");
  if (!bare) return false;
  // Détection volontairement permissive (lettres d'emprunt incluses) : la
  // validation exacte par attestation reste, elle, stricte. Seules les
  // lettres non latines de base et les chiffres excluent le jeton.
  if (/[^a-zŋɲ]/.test(bare)) return false;
  // Voyelles mixtes adjacentes (oi, ou, au, ai…) : marqueur français.
  for (let i = 1; i < bare.length; i++) {
    if ("aeiou".includes(bare[i - 1]) && "aeiou".includes(bare[i]) && bare[i - 1] !== bare[i]) return false;
  }
  // Suites consonantiques : initiale/finale au plus 1, interne au plus 2.
  const runs = bare.match(/[^aeiouŋɲ]+/g) || [];
  for (let i = 0; i < runs.length; i++) {
    if (runs[i].length > 2) return false;
    if (runs[i].length === 2 && (i === 0 || i === runs.length - 1)) return false;
    if (runs[i].length === 2 && ["ch", "gn", "ll", "qu", "ph", "th"].includes(runs[i])) return false;
  }
  if (!/[aeiou]/.test(bare)) return false;
  if (/(tion|sion|ment|ette|eaux|aux|ance|ence|ite|ais|ait|aient|ez|iez|ons|ent|er)$/.test(bare)) return false;
  return true;
}

function remoteGuardSpanLooksFrench(foldedTokens) {
  if (!foldedTokens.length) return false;
  if (foldedTokens.length === 1) return REMOTE_GUARD_FRENCH_TOKENS.has(foldedTokens[0]);
  return foldedTokens.some((token) => REMOTE_GUARD_FRENCH_TOKENS.has(token));
}

function remoteGuardFoldedTokens(text) {
  return String(text || "")
    .split(/[^\p{L}\p{M}\d'-]+/u)
    .filter(Boolean)
    .map((token) => remoteGuardFoldToken(token));
}

function extractRemoteSoninkeCandidates(answer) {
  const text = String(answer || "");
  const candidates = [];
  const wordCache = soninkeFormWordCache();
  const push = (value) => {
    const trimmed = String(value || "").trim();
    if (trimmed) candidates.push(trimmed);
  };
  // 1. Le balisage pair est par construction une forme soninkée proposée.
  for (const match of text.matchAll(/\{\{pair:([^|}]+)\|/g)) push(match[1]);
  // 2. Citations entre guillemets, sauf jugement français (mots-outils
  // français présents) — sauf caractère soninké fort ou jetons tous attestés.
  const quotedPatterns = [/«([^»]+)»/g, /“([^”]+)”/g, /"([^"\n]+)"/g, /‘([^’]+)’/g, /(?:^|[\s(])'([^'\n]{2,}?)'(?=[\s).,;:!?]|$)/g];
  for (const pattern of quotedPatterns) {
    for (const match of text.matchAll(pattern)) {
      const span = String(match[1] || "").trim();
      if (!span) continue;
      const foldedTokens = remoteGuardFoldedTokens(remoteGuardSkeleton(span));
      const allKnown = foldedTokens.length > 0 && foldedTokens.every((token) => wordCache.has(remoteGuardFoldToken(token)));
      if (remoteGuardSpanLooksFrench(foldedTokens) && !remoteGuardHasStrongChar(remoteGuardSkeleton(span)) && !allKnown) continue;
      push(span);
    }
  }
  // 3. Suites non citées : balises et citations masquées, puis jetons
  // soninké-vraisemblables consécutifs (attestés, porteurs d'un caractère
  // fort, particules, ou phonotactiquement plausibles hors français).
  const masked = text
    .replace(/\{\{pair:[^}]*\}\}/g, (m) => " ".repeat(m.length))
    .replace(/«[^»]*»|“[^”]*”|"[^"\n]*"|‘[^’]*’/g, (m) => " ".repeat(m.length));
  const tokenRe = /[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*/gu;
  let run = [];
  const flushRun = () => {
    if (!run.length) return;
    if (run.length >= 3 || run.some((token) => token.strong)) {
      push(text.slice(run[0].index, run[run.length - 1].index + run[run.length - 1].raw.length));
    }
    run = [];
  };
  let prevEnd = -1;
  for (const match of masked.matchAll(tokenRe)) {
    const raw = match[0];
    // Ponctuation de phrase ou citation masquée entre deux jetons : la suite
    // soninkée ne franchit pas cette frontière (« composée : N wa maro... »).
    if (prevEnd >= 0 && /[.!?;:,…]/.test(masked.slice(prevEnd, match.index))) flushRun();
    if (prevEnd >= 0 && / {3,}/.test(masked.slice(prevEnd, match.index))) flushRun();
    const skeleton = remoteGuardSkeleton(raw);
    const folded = remoteGuardFoldToken(skeleton);
    const strong = remoteGuardHasStrongChar(skeleton);
    const known = wordCache.has(remoteGuardFoldToken(raw));
    const suggestive = known || strong ||
      (!REMOTE_GUARD_FRENCH_TOKENS.has(folded) && (REMOTE_GUARD_PARTICLE_TOKENS.has(folded) || remoteGuardTokenPlausible(folded)));
    if (suggestive) run.push({ raw, index: match.index, strong });
    else flushRun();
    prevEnd = match.index + raw.length;
  }
  flushRun();
  return [...new Set(candidates)];
}

function remoteAnswerHasUnvalidatedSoninke(answer) {
  const candidates = extractRemoteSoninkeCandidates(answer);
  if (!candidates.length) return false;
  const sentenceKeys = attestedSoninkeSentenceKeySet();
  const wordCache = soninkeFormWordCache();
  for (const candidate of candidates) {
    // Homoglyphe cyrillique/grec ou pleine chasse détecté dans la forme
    // brute : jamais accepté par conversion en latin, même si le squelette
    // correspond à une forme attestée.
    if (/[\u0370-\u03FF\u0400-\u052F\uFF01-\uFF5E]/.test(candidate)) return true;
    const key = normalizeLexicalKey(candidate).replace(/[?.!…]+$/, "").trim();
    const tokens = key.split(/\s+/).filter(Boolean);
    if (tokens.length <= 1) {
      // Égalité exacte du jeton normalisé — jamais de sous-chaîne.
      if (!wordCache.has(normalizeWord(candidate))) return true;
    } else if (!sentenceKeys.has(key)) {
      return true;
    }
  }
  return false;
}

async function generateConversationResponse(message, conversation) {
  const localResponse = generateResponse(message);
  const localTrace = state.lastLinguisticTrace ? { ...state.lastLinguisticTrace } : null;
  const responseLanguage = window.SONINKEGPT_RESPONSE_LANGUAGE === "en" ? "en" : "fr";
  const mode = inferConversationalMode(message) || "general";
  const normalizedMessage = normalizeWord(message);
  const isExplanatory = /\b(explique|expliquer|pourquoi|comment fonctionne|difference|histoire|culture|tradition|grammaire|conjugaison|definition|definis|signifie|analyse|compare|resume|what does|explain|meaning)\b/.test(normalizedMessage);
  const messageWordCount = String(message || "").trim().split(/\s+/).filter(Boolean).length;

  // Interface anglaise : seules les gloses anglaises explicitement validées
  // du dictionnaire local sont utilisées ; jamais de devinette distante.
  if (responseLanguage === "en") {
    const englishLocal = buildEnglishLocalFallback(message);
    if (englishLocal) {
      setLinguisticTrace({
        status: localTrace?.status === LINGUISTIC_STATUSES.VALIDATED ? LINGUISTIC_STATUSES.VALIDATED : LINGUISTIC_STATUSES.UNAVAILABLE,
        sentence: localTrace?.sentence || null,
        entryIds: localTrace?.entryIds || [],
        ruleIds: localTrace?.ruleIds || [],
      });
      return englishLocal;
    }
    if (mode === "translation_vocabulary" || (!isExplanatory && messageWordCount <= 3)) {
      setLinguisticTrace({ status: LINGUISTIC_STATUSES.UNAVAILABLE, entryIds: localTrace?.entryIds || [], missing: [String(message || "").trim()] });
      return "*I don't yet have the validated linguistic elements needed to construct this sentence. I couldn't find a confirmed English–Soninke entry for “" +
        String(message || "").trim() + "”. I won't guess a translation; please try a longer phrase or submit this word for linguistic validation.*";
    }
  }

  // Traduction de phrases : le moteur local contrôlé est l'autorité unique.
  // Le modèle distant ne doit ni inventer, ni compléter, ni remplacer une
  // phrase soninkée (statuts VALIDÉ / PROPOSITION / INDISPONIBLE locaux).
  if (mode === "translation_vocabulary") return localResponse;

  // Recherches lexicales courtes déjà répondues localement : ne jamais
  // attendre un backend en démarrage à froid.
  if (!isExplanatory && messageWordCount <= 4 && localResponse.includes("{{pair:")) return localResponse;
  if (!shouldUseConversationalApi(message)) return localResponse;

  const apiBase = String(window.SONINKEGPT_API_BASE || "https://soninkegpt-voice-api.onrender.com").trim().replace(/\/$/, "");
  const teachingRequest = /\b(enseigne|enseigner|apprends|apprendre|cours|lecon|lecons|initie|initiation)\b/.test(normalizeWord(message));
  const history = (conversation?.messages || [])
    .slice(0, -1)
    .filter((item) => (item.role === "user" || item.role === "assistant") && String(item.content || "").trim())
    .slice(-20)
    .map((item) => ({ role: item.role, content: String(item.content).slice(0, 4000) }));
  const followUpReference = /\b(pourquoi|comment|alors|et|mais)\b.*\b(ignor|oubli|omis|premier|premiere|phrase|mot|corpus|réponse|reponse|ça|cela|lui|le|la|les)\b/i.test(normalizeWord(message)) ||
    /\b(cette phrase|la phrase précédente|le mot précédent|tu l'as|vous l'avez|dans le corpus)\b/i.test(normalizeWord(message));
  const previousUserMessages = history.filter((item) => item.role === "user").slice(-2).map((item) => item.content);
  const contextualQuery = followUpReference && previousUserMessages.length
    ? [...previousUserMessages, message].join(" ")
    : message;
  const retrievalQuery = teachingRequest
    ? buildTeachingCorpusQuery(conversation, message)
    : contextualQuery;
  const retrieved = buildLocalCorpusContext(retrievalQuery);

  try {
    // Le backend distant est optionnel (explications, culture) : borne courte
    // et repli local systématique. Le démarrage à froid de Render est traité
    // comme un cas normal, jamais comme un blocage de l'interface.
    const chatTimeoutMs = 9000;
    const chatController = typeof AbortController === "function" ? new AbortController() : null;
    const chatTimeoutId = chatController ? setTimeout(() => chatController.abort(), chatTimeoutMs) : null;
    let response;
    try {
      response = await fetch(apiBase + "/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: chatController ? chatController.signal : undefined,
        body: JSON.stringify({
          message: String(message).slice(0, 4000),
          mode,
          response_language: responseLanguage,
          history,
          corpus_context: retrieved.context,
          temporal_context: isTemporalQuestion(message) ? JSON.stringify(getTemporalFacts()) : "",
          web_search: mode === "culture_history"
        })
      });
    } finally {
      if (chatTimeoutId !== null) clearTimeout(chatTimeoutId);
    }
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !String(payload.answer || "").trim()) throw new Error("chat_unavailable");
    const answer = String(payload.answer).trim();
    // Garde-fou linguistique local : aucune forme soninkée distante n'est
    // acceptée sans attestation locale ou construction locale tracée.
    if (remoteAnswerHasUnvalidatedSoninke(answer)) {
      console.warn("[SoninkeGPT chat] remote Soninke form rejected by local linguistic guard", { mode });
      if (responseLanguage === "en") {
        const englishFallback = buildEnglishLocalFallback(message);
        if (englishFallback) return englishFallback;
        return "*I don't yet have the validated linguistic elements needed to construct this sentence. I won't guess a translation.*";
      }
      return localResponse + "\n\n*Le mode conversationnel distant a proposé une forme soninkée non attestée localement ; réponse locale affichée.*";
    }
    if (localTrace) {
      setLinguisticTrace({ ...localTrace, notes: [...(localTrace.notes || []), "remote_explanation_accepted_after_guard"] });
    }
    return answer;
  } catch (error) {
    console.warn("[SoninkeGPT chat] distant response unavailable; using local fallback", {
      mode,
      reason: error?.name || "unknown",
      message: error?.message || String(error || "unknown")
    });
    if (responseLanguage === "en") {
      const localEnglishMatch = buildEnglishLocalFallback(message);
      if (localEnglishMatch) return localEnglishMatch;
      const requestedTerm = String(message || "").trim();
      return "*The English response service is temporarily unavailable. I also couldn't find a confirmed English–Soninke entry for “" +
        requestedTerm + "” in the local dictionary. I won't guess a translation; please try a longer phrase or submit this word for linguistic validation.*";
    }
    return localResponse + "\n\n*Le mode conversationnel distant est temporairement indisponible ; réponse locale affichée.*";
  }
}

// ── Envoi universel : fonctionne À TOUT MOMENT (zéro blocage) ──
// Lecture vocale : prioriser les phrases attestées et les enregistrements validés.
function submitMessage(text, opts = {}) {
  ensureAudioUnlocked();
  const value = String(text || "").trim();
  if (!value) {
    $("#message-input").focus();
    return;
  }
  if (state.isGenerating || state.activeStream) {
    flushActiveStream();
  }
  sendMessage(value, opts);
}

async function sendMessage(text, opts = {}) {
  const cleanText = String(text || "").trim();
  if (!cleanText) return;

  stopSpeech();
  if (state.listening) cancelListening();

  // Créer une discussion si nécessaire
  if (!state.activeConversationId) {
    const conv = createConversation(cleanText.slice(0, 40));
    state.activeConversationId = conv.id;
    updateTopbarTitle();
  }

  const conv = getConversation(state.activeConversationId);
  if (!conv) return;

  const userMsg = { role: "user", content: cleanText };
  if (opts.voiceNoteUrl) userMsg.voiceNoteUrl = opts.voiceNoteUrl;
  conv.messages.push(userMsg);

  if (conv.messages.length === 1) {
    conv.title = cleanText.slice(0, 40) + (cleanText.length > 40 ? "…" : "");
  }
  conv.updatedAt = Date.now();
  saveConversations();

  renderMessages();
  renderConversationList();
  clearInput();

  state.isGenerating = true;
  updateSendButton();
  showTypingIndicator();

  // Une réponse linguistique doit voir le corpus complet : lexique, variantes,
  // exemples, règles grammaticales et index. Répondre après le seul lexique
  // principal créait des résultats différents selon le moment du premier envoi.
  const corpusReady = state.coreDataReady || state.dataReady;
  if (corpusReady) {
    try { await corpusReady; } catch (error) {
      console.error("[SoninkeGPT] corpus readiness failed before response", error);
    }
  }

  const response = await generateConversationResponse(cleanText, conv);
  const linguisticTrace = state.lastLinguisticTrace ? { ...state.lastLinguisticTrace } : null;
  const pendingSession = { conv, fullText: response, messageCreated: false, timer: null, linguisticTrace };
  state.activeStream = pendingSession;

  pendingSession.timer = setTimeout(() => {
    if (state.activeStream !== pendingSession) return;
    removeTypingIndicator();
    conv.messages.push({ role: "assistant", content: "", ...(pendingSession.linguisticTrace ? { linguisticTrace: pendingSession.linguisticTrace } : {}) });
    pendingSession.messageCreated = true;
    renderMessages();
    streamMessage(conv, response, !!opts.forceVoiceReply);
  }, 180);
}

// Envoi d'une note vocale enregistrée quand le navigateur n'a pas de moteur STT cloud
async function sendRecordedVoiceMessage(voiceNoteUrl) {
  ensureAudioUnlocked();
  if (state.isGenerating || state.activeStream) flushActiveStream();

  // Même garantie de corpus complet pour une transcription ou demande vocale.
  const corpusReady = state.coreDataReady || state.dataReady;
  if (corpusReady) {
    try { await corpusReady; } catch (error) {
      console.error("[SoninkeGPT] corpus readiness failed before voice response", error);
    }
  }

  if (!state.activeConversationId) {
    const conv = createConversation(window.SoninkeI18n ? window.SoninkeI18n.t("common.soninke_voice_message") : "Message vocal soninké");
    state.activeConversationId = conv.id;
    updateTopbarTitle();
  }
  const conv = getConversation(state.activeConversationId);
  if (!conv) return;

  conv.messages.push({
    role: "user",
    content: "Message vocal enregistré",
    voiceNoteUrl,
  });
  conv.updatedAt = Date.now();
  saveConversations();
  renderMessages();
  renderConversationList();

  state.isGenerating = true;
  updateSendButton();
  showTypingIndicator();

  const response =
    `Votre message vocal a bien été enregistré : il est réécoutable juste au-dessus.\n\n` +
    `Ce navigateur ne fournit pas de transcription automatique fiable, donc je ne devine pas son contenu. Écrivez votre question pour une réponse précise.\n\n` +
    `**Formes attestées pour démarrer**\n` +
    soninkeBlock("Xa wouy Diom", "Bonjour ! (salutation respectueuse)", "expression") +
    soninkeBlock("Toora nta", "Tout va bien.", "expression") +
    soninkeBlock("Nawari", "Merci.", "mot") +
    soninkeBlock("oyi waxati", "Au revoir.", "expression") +
    `Chaque forme est lue avec la voix de référence lorsqu'un enregistrement existe.\n\n` +
    levelNote();
  const pendingSession = { conv, fullText: response, messageCreated: false, timer: null };
  state.activeStream = pendingSession;
  pendingSession.timer = setTimeout(() => {
    if (state.activeStream !== pendingSession) return;
    removeTypingIndicator();
    conv.messages.push({ role: "assistant", content: "" });
    pendingSession.messageCreated = true;
    renderMessages();
    streamMessage(conv, response, true);
  }, 180);
}

// ── Liste des discussions ──
function renderConversationList() {
  const list = $("#conversation-list");
  const searchQuery = ($("#search-conversations").value || "").toLowerCase();

  let filtered = state.conversations;
  if (searchQuery) {
    filtered = filtered.filter(
      (c) =>
        c.title.toLowerCase().includes(searchQuery) ||
        c.messages.some((m) => String(m.content || "").toLowerCase().includes(searchQuery))
    );
  }

  if (filtered.length === 0) {
    list.innerHTML = `<div class="conv-empty">
      ${searchQuery ? "Aucune discussion trouvée" : "Aucune discussion pour le moment"}
    </div>`;
    return;
  }

  const now = Date.now();
  const day = 86400000;
  const groups = { "Aujourd'hui": [], "Hier": [], "7 derniers jours": [], "30 derniers jours": [], "Plus ancien": [] };

  for (const conv of filtered) {
    const age = now - conv.updatedAt;
    if (age < day) groups["Aujourd'hui"].push(conv);
    else if (age < 2 * day) groups["Hier"].push(conv);
    else if (age < 7 * day) groups["7 derniers jours"].push(conv);
    else if (age < 30 * day) groups["30 derniers jours"].push(conv);
    else groups["Plus ancien"].push(conv);
  }

  let html = "";
  for (const [label, convs] of Object.entries(groups)) {
    if (!convs.length) continue;
    html += `<div class="conv-group-label">${label}</div>`;
    for (const conv of convs) {
      const isActive = conv.id === state.activeConversationId;
      html += `<div class="conv-item${isActive ? " active" : ""}" data-conv-id="${conv.id}">
        <span class="conv-item-title">${esc(conv.title)}</span>
        <button type="button" class="conv-item-menu" data-menu-id="${conv.id}" aria-label="Options">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/></svg>
        </button>
      </div>`;
    }
  }

  list.innerHTML = html;

  list.querySelectorAll(".conv-item").forEach((item) => {
    item.addEventListener("click", (e) => {
      if (e.target.closest(".conv-item-menu")) return;
      openConversation(item.dataset.convId);
    });
  });

  list.querySelectorAll(".conv-item-menu").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      showContextMenu(btn, btn.dataset.menuId);
    });
  });
}

function openConversation(id) {
  if (state.activeStream) flushActiveStream();
  state.activeConversationId = id;
  renderConversationList();
  renderMessages();
  updateTopbarTitle();
  closeSidebar();
}

function startNewChat() {
  if (state.activeStream) flushActiveStream();
  stopSpeech();
  state.activeConversationId = null;
  renderConversationList();
  renderMessages();
  updateTopbarTitle();
  closeSidebar();
  $("#message-input").focus();
}

function updateTopbarTitle() {
  const title = $("#topbar-title");
  if (state.activeConversationId) {
    const conv = getConversation(state.activeConversationId);
    title.textContent = conv ? conv.title : "Nouvelle discussion";
  } else {
    title.textContent = "Nouvelle discussion";
  }
}

// ── Context Menu & Modale de suppression ──
let contextMenuConvId = null;

function showContextMenu(anchor, convId) {
  contextMenuConvId = convId;
  const menu = $("#context-menu");
  const rect = anchor.getBoundingClientRect();
  menu.style.top = rect.bottom + 4 + "px";
  menu.style.left = Math.min(rect.left, window.innerWidth - 180) + "px";
  menu.classList.add("visible");

  const close = (e) => {
    if (!menu.contains(e.target)) {
      menu.classList.remove("visible");
      document.removeEventListener("click", close);
    }
  };
  setTimeout(() => document.addEventListener("click", close), 10);
}

function handleContextAction(action) {
  $("#context-menu").classList.remove("visible");
  if (!contextMenuConvId) return;

  if (action === "rename") {
    const conv = getConversation(contextMenuConvId);
    if (!conv) return;
    const newTitle = prompt(window.SoninkeI18n ? window.SoninkeI18n.tr("Nouveau titre :") : "Nouveau titre :", conv.title);
    if (newTitle && newTitle.trim()) {
      conv.title = newTitle.trim().slice(0, 40);
      conv.updatedAt = Date.now();
      saveConversations();
      renderConversationList();
      updateTopbarTitle();
    }
  } else if (action === "delete") {
    showDeleteModal(contextMenuConvId);
  }
}

let deleteTargetId = null;

function showDeleteModal(convId) {
  deleteTargetId = convId;
  $("#delete-modal").classList.add("visible");
}

function confirmDelete() {
  if (deleteTargetId) {
    deleteConversation(deleteTargetId);
    if (state.activeConversationId === deleteTargetId) {
      state.activeConversationId = null;
    }
    renderConversationList();
    renderMessages();
    updateTopbarTitle();
  }
  deleteTargetId = null;
  $("#delete-modal").classList.remove("visible");
}

// ── Gestion unifiée des panneaux du menu (Assistant vocal, Lexique Audio, Favoris, Paramètres) ──
function syncNavActiveState() {
  $$(".sidebar-action[data-open-panel]").forEach((btn) => {
    const modal = $(`#${btn.dataset.openPanel}`);
    const isOpen = Boolean(modal && modal.classList.contains("visible"));
    btn.classList.toggle("active", isOpen);
    btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
  });
}

function closeAllModals() {
  $$(".modal-overlay.visible").forEach((m) => m.classList.remove("visible"));
  // L'Académie gère aria-hidden en plus de la visibilité CSS : garder les deux états synchronisés
  // y compris lors d'une fermeture globale (Échap ou ouverture d'un autre panneau).
  const academyModal = $("#academy-modal");
  if (academyModal) {
    academyModal.setAttribute("aria-hidden", "true");
    $("#academy-btn")?.setAttribute("aria-expanded", "false");
  }
  const anDutuModal = $("#an-dutu-modal");
  if (anDutuModal) {
    anDutuModal.setAttribute("aria-hidden", "true");
    $("#an-dutu-btn")?.setAttribute("aria-expanded", "false");
  }
  const contributionModal = $("#community-contribution-modal");
  if (contributionModal) contributionModal.setAttribute("aria-hidden", "true");
  syncNavActiveState();
}

function openVoicePanel() {
  closeAllModals();
  closeSidebar();
  const modal = $("#voice-modal");
  if (modal) {
    modal.classList.add("visible");
    syncNavActiveState();
    const quickInput = $("#quick-translate-input");
    if (quickInput) quickInput.focus();
  }
}

function openSettingsPanel() {
  closeAllModals();
  closeSidebar();
  const modal = $("#settings-modal");
  if (modal) {
    modal.classList.add("visible");
    syncNavActiveState();
  }
}

function openCommunityContributionPanel(context = {}) {
  closeAllModals();
  closeSidebar();
  const modal = $("#community-contribution-modal");
  if (!modal) return;
  modal.classList.add("visible");
  modal.setAttribute("aria-hidden", "false");
  syncCommunityContributionLanguage();
  const typeOptions = {
    word:"Mot", expression:"Expression", sentence:"Phrase", proverb:"Proverbe",
    riddle:"Devinette", correction:"Correction", artist:"Artiste",
    history:"Histoire", culture:"Culture", place:"Lieu", archive:"Archive", other:"Autre"
  };
  const typeField = $("#community-contribution-type");
  if (typeField && context.type && typeOptions[context.type]) typeField.value = typeOptions[context.type];
  const subjectField = $("#community-contribution-subject");
  if (subjectField && context.subject) subjectField.value = String(context.subject).slice(0, 240);
  const dossierField = $("#community-contribution-related-dossier");
  if (dossierField) dossierField.value = String(context.relatedDossier || context.subject || "").slice(0, 240);
  syncCommunityContributionFields();
  syncNavActiveState();
  const field = context.subject ? subjectField : ($("#community-contribution-form-value"));
  if (field) field.focus();
}

window.SoninkeGPTOpenCommunityContribution = openCommunityContributionPanel;

function syncCommunityContributionFields() {
  const type = $("#community-contribution-type")?.value || "Mot";
  const lexical = ["Mot", "Expression", "Phrase", "Proverbe", "Devinette", "Correction"].includes(type);
  const linguisticFields = $("#community-contribution-linguistic-fields");
  const memoryFields = $("#community-contribution-memory-fields");
  if (linguisticFields) linguisticFields.hidden = !lexical;
  if (memoryFields) memoryFields.hidden = lexical;
  const formValue = $("#community-contribution-form-value");
  const subject = $("#community-contribution-subject");
  const details = $("#community-contribution-content");
  if (formValue) formValue.required = lexical;
  if (subject) subject.required = !lexical;
  if (details) details.required = !lexical;
}

function syncCommunityContributionLanguage() {
  const language = window.SoninkeI18n?.getLanguage?.() === "en" ? "en" : "fr";
  $$("[data-community-fr][data-community-en]").forEach((node) => {
    node.textContent = node.dataset["community" + (language === "en" ? "En" : "Fr")];
  });
  $$("#community-contribution-modal [data-community-placeholder-fr][data-community-placeholder-en]").forEach((node) => {
    node.placeholder = node.dataset["communityPlaceholder" + (language === "en" ? "En" : "Fr")];
  });
  const closeButton = $("#community-contribution-close");
  if (closeButton) closeButton.setAttribute("aria-label", language === "en" ? closeButton.dataset.communityAriaEn : closeButton.dataset.communityAriaFr);
}

// Écoute d'un extrait réel de la voix de référence, avec sa traduction.
let referenceSampleCursor = 0;

function playReferenceSample() {
  ensureAudioUnlocked();
  const priority = [
    "Daga goli", "Li taxu", "Mpai reni", "Mpai telle",
    "lemine ke", "maro ke", "koota su", "an wouydiom", "Xa wouy Diom",
  ];
  const available = priority.map((text) => findAudioInfo(text)).filter(Boolean);
  let info = available.length
    ? available[referenceSampleCursor++ % available.length]
    : state.audioList.find((item) => item && item.url);
  if (!info) {
    const emptyMsg = "Aucun enregistrement de référence n'est encore disponible dans le corpus local.";
    showVoiceStatus(emptyMsg, 4200);
    const refStatus = $("#ref-voice-status");
    if (refStatus) {
      refStatus.textContent = emptyMsg;
      refStatus.hidden = false;
    }
    return;
  }
  const entry = state.entries.find((e) => normalizeWord(e.soninke) === normalizeWord(info.text));
  const translation = info.francais || (entry ? entry.francais : "");
  const summary = `Voix de référence · « ${info.text} »${translation ? ` — ${translation}` : ""}`;
  showVoiceStatus(summary, 4200);
  const refStatus = $("#ref-voice-status");
  if (refStatus) {
    refStatus.textContent = summary;
    refStatus.hidden = false;
  }
  playWordAudio(info.text);
}

// ── Favoris : proverbes, histoires, phrases et traductions à réécouter ──
function openFavoritesPanel() {
  closeAllModals();
  closeSidebar();
  renderFavorites();
  const modal = $("#favorites-modal");
  if (modal) {
    modal.classList.add("visible");
    syncNavActiveState();
  }
}

function matchesFavoriteFilter(item, filter) {
  if (!filter || filter === "all") return true;
  const type = String(item.type || "").toLowerCase();
  if (filter === "traduction") {
    return type === "traduction" || type === "mot" || type === "expression";
  }
  return type === filter;
}

function favoriteTypeLabel(type) {
  switch (String(type || "").toLowerCase()) {
    case "proverbe": return "Proverbe";
    case "histoire": return "Histoire";
    case "phrase": return "Phrase";
    case "expression": return "Expression";
    case "mot":
    case "traduction":
    default: return "Traduction";
  }
}

function renderFavorites() {
  const list = $("#favorites-list");
  if (!list) return;
  const filter = state.favoriteFilter;
  const items = state.favorites.filter((f) => matchesFavoriteFilter(f, filter));

  if (!items.length) {
    list.innerHTML = `<div class="favorites-empty">
      ${state.favorites.length
        ? "Aucun favori enregistré dans cette catégorie."
        : "Aucun favori pour le moment.<br>Enregistrez vos proverbes, histoires, phrases et traductions ci-dessus ou via l'étoile à côté de chaque forme soninké."}
    </div>`;
    updateFavoritesCount();
    return;
  }

  list.innerHTML = items
    .map((f) => {
      const audio = findAudioInfo(f.snk);
      const typeLabel = favoriteTypeLabel(f.type);
      return `<div class="favorite-item" data-fav-key="${esc(favoriteKey(f.snk, f.fr))}">
        <div class="favorite-item-main">
          <div class="favorite-item-snk" lang="snk">${esc(f.snk)}</div>
          <div class="favorite-item-fr">${esc(f.fr || "Traduction non renseignée")}</div>
          <div class="favorite-item-meta">${typeLabel} · ${audio ? "Voix de référence disponible" : "Audio de référence à enregistrer"}</div>
        </div>
        <div class="favorite-item-actions">
          <button type="button" class="audio-play-btn${audio ? "" : " audio-unavailable"}" data-audio-word="${esc(f.snk)}" title="Écouter avec la voix de référence" aria-label="Écouter ${esc(f.snk)}">${ICONS.speaker}</button>
          <button type="button" class="favorite-remove" data-fav-remove="${esc(f.snk)}|${esc(f.fr)}" title="Retirer des favoris" aria-label="Retirer ${esc(f.snk)} des favoris">${ICONS.trash}</button>
        </div>
      </div>`;
    })
    .join("");

  updateFavoritesCount();
}

// ── Lexique Audio & Explorateur des enregistrements intégrés ──
let dictDirection = "recent";
let dictAudioDisplayLimit = MAX_DISPLAY;
let dictAudioLastQuery = null;

function openDictionaryPanel(initialDir = null) {
  closeAllModals();
  closeSidebar();
  if (initialDir) {
    dictDirection = initialDir;
    $$(".dict-filter[data-dir]").forEach((b) => b.classList.toggle("active", b.dataset.dir === dictDirection));
  }
  const modal = $("#dictionary-modal");
  if (modal) {
    modal.classList.add("visible");
    syncNavActiveState();
  }
  renderDictResults();
  if (!state.audioMetadataLoaded && typeof ensureAudioMetadataLoaded === "function") {
    ensureAudioMetadataLoaded()
      .then(() => renderDictResults())
      .catch((error) => console.warn("[SoninkeGPT] audio metadata unavailable", error));
  }
  const searchInput = $("#dict-search");
  if (searchInput) searchInput.focus();
}

function renderDictResults() {
  const query = normalizeWord($("#dict-search").value);
  const container = $("#dict-results");

  // Onglet dédié aux enregistrements de référence
  if (dictDirection === "audio") {
    if (dictAudioLastQuery !== query) {
      dictAudioLastQuery = query;
      dictAudioDisplayLimit = MAX_DISPLAY;
    }
    const allMatchingAudios = state.audioList
      .filter((item) => {
        if (isExcludedForm(item.text)) return false;
        if (!query) return true;
        return normalizeWord(item.text).includes(query) || normalizeWord(item.francais || "").includes(query) || String(item.id || "").includes(query);
      })
      // Les lots validés les plus récents apparaissent en premier. Les dates sont
      // portées par le manifeste central ; les anciens lots restent accessibles ensuite.
      .sort((a, b) => {
        const aDate = Date.parse(a.validation_date || a.date_validation_prononciation || "") || 0;
        const bDate = Date.parse(b.validation_date || b.date_validation_prononciation || "") || 0;
        if (aDate !== bDate) return bDate - aDate;
        const aBatch = String(a.validation_batch || "");
        const bBatch = String(b.validation_batch || "");
        if (aBatch !== bBatch) return bBatch.localeCompare(aBatch, "fr");
        return normalizeWord(a.text).localeCompare(normalizeWord(b.text), "fr");
      });
    const matchingAudios = allMatchingAudios.slice(0, dictAudioDisplayLimit);

    if (!matchingAudios.length) {
      container.innerHTML = `<div class="dict-empty">Aucun enregistrement correspondant.</div>`;
      return;
    }

    container.innerHTML = `
      <div class="dict-review-summary" aria-live="polite">Affichage de ${matchingAudios.length} enregistrement(s) sur ${allMatchingAudios.length} correspondant(s). Tous les audios restent accessibles par la recherche.</div>
    ` + matchingAudios
      .map((a) => {
        const fav = isFavorite(a.text, a.francais || "");
        return `<div class="dict-card">
          <div class="dict-card-head">
            <h4 lang="snk">${esc(a.text)}</h4>
            <button type="button" class="audio-play-btn" data-audio-word="${esc(a.text)}" title="Écouter avec la voix de référence" aria-label="Écouter ${esc(a.text)}">${ICONS.speaker}<span>Écouter</span></button>
            <button type="button" class="fav-toggle${fav ? " is-favorite" : ""}" data-fav-snk="${esc(a.text)}" data-fav-fr="${esc(a.francais || "")}" data-fav-type="${a.text.split(/\s+/).length > 1 ? "phrase" : "mot"}" aria-pressed="${fav ? "true" : "false"}" aria-label="Ajouter ${esc(a.text)} aux favoris">${fav ? ICONS.starFilled : ICONS.star}</button>
          </div>
          <div class="dict-translation">${a.unmapped ? "Correspondance lexicale à identifier — fichier conservé sans attribution de mot." : a.francais ? esc(a.francais) : a.traduction_statut === "a_identifier" ? "Traduction à établir : la source lexicale ne fournit pas de glose exploitable." : "Traduction non renseignée"}</div>
          <div class="dict-meta">
            <span class="pair-badge ${a.unmapped ? "is-review" : a.cultural ? "is-attested" : (a.linguistic_validation || a.validation_prononciation === "validee_par_referent" || a.validation_prononciation === "validee_par_referent_linguistique") ? "is-attested" : a.generated ? "is-review" : "is-attested"}">${a.unmapped ? "WAV conservé · mot à identifier" : a.cultural ? (a.textStatus === "candidate_unverified" ? "Prononciation validée · sens à confirmer" : "Prononciation validée par l'utilisateur") : (a.linguistic_validation || a.validation_prononciation === "validee_par_referent" || a.validation_prononciation === "validee_par_referent_linguistique") ? "Prononciation validée par le référent" : a.generated ? "Audio généré · prononciation à valider" : "Enregistrement de référence"}</span>
            ${a.cultural ? `<span>${esc(a.category === "proverb" ? "Proverbe" : a.category === "riddle" ? "Devinette" : "Expression")}</span>` : ""}
            ${a.traduction_statut ? '<span class="pair-badge ' + (a.traduction_statut === "valide_par_referent_linguistique" ? "is-attested" : "is-review") + '">' + (a.traduction_statut === "valide_par_referent_linguistique" ? "Traduction validée par le référent" : a.traduction_statut === "candidat_source_a_valider" ? "Traduction du dictionnaire · à confirmer" : a.traduction_statut === "a_identifier" ? "Traduction à identifier" : "Traduction à vérifier") + '</span>' : ""}
            ${a.lemme_canonique ? '<span>Entrée de référence : ' + esc(a.lemme_canonique) + '</span>' : ""}
            <span>${esc(String(a.url || "").split("/").pop() || "")}</span>
          </div>
        </div>`;
      })
      .join("");

    if (matchingAudios.length < allMatchingAudios.length) {
      const remaining = allMatchingAudios.length - matchingAudios.length;
      const nextCount = Math.min(MAX_DISPLAY, remaining);
      container.insertAdjacentHTML("beforeend", `
        <div class="dict-audio-pagination">
          <button type="button" class="btn-ghost dict-audio-more">Afficher les ${nextCount} enregistrements suivants</button>
          <span class="dict-meta">Encore ${remaining} enregistrement(s) à afficher</span>
        </div>
      `);
      container.querySelector(".dict-audio-more")?.addEventListener("click", () => {
        dictAudioDisplayLimit += MAX_DISPLAY;
        renderDictResults();
      });
    }
    return;
  }

  if (dictDirection === "review") {
    const reviewRecords = state.documentCollisionRecords || [];
    const reviewFilterButton = document.querySelector('.dict-filter[data-dir="review"]');
    if (reviewFilterButton) reviewFilterButton.textContent = `À arbitrer (${reviewRecords.length})`;
    const filtered = reviewRecords
      .filter((row) => {
        if (!query) return true;
        const searchable = normalizeWord([
          row.soninke,
          row.francais_document,
          row.francais_lexique,
          row.categorie_document,
          row.classe_triage,
          row.niveau_risque,
          row.action_recommandee,
          row.id_lexique,
        ].join(" "));
        return searchable.includes(query);
      })
      .sort((a, b) => Number(a.ordre_dans_rapport || 0) - Number(b.ordre_dans_rapport || 0));
    if (!filtered.length) {
      container.innerHTML = `<div class="dict-empty">Aucune collision à arbitrer pour cette recherche.</div>`;
      return;
    }
    const displayed = filtered.slice(0, MAX_DISPLAY);
    container.innerHTML = `
      <div class="dict-review-summary">Affichage de ${displayed.length} fiche(s) sur ${filtered.length} résultat(s), parmi ${reviewRecords.length} collisions conservées. Ces gloses restent à arbitrer et ne sont pas des traductions validées.</div>
      ` + displayed.map((row) => `
        <div class="dict-card dict-collision-card" data-collision-id="${esc(row.ordre_dans_rapport || "")}">
          <div class="dict-card-head">
            <h4 lang="snk">${esc(row.soninke)}</h4>
            <span class="pair-badge is-review">À arbitrer</span>
          </div>
          <div class="dict-translation"><strong>Glose du document :</strong> ${esc(row.francais_document)}</div>
          <div class="dict-definition"><strong>Glose actuelle du lexique :</strong> ${esc(row.francais_lexique)}</div>
          <div class="dict-meta">
            <span>${esc(row.categorie_document)}</span>
            <span>Classe : ${esc(String(row.classe_triage || "").replace(/_/g, " "))}</span>
            <span>Risque : ${esc(row.niveau_risque)}</span>
            <span>Action : ${esc(row.action_recommandee)}</span>
            <span>Entrée actuelle : ${esc(row.id_lexique)}</span>
          </div>
        </div>`).join("");
    return;
  }

  const referenceItems = (state.referenceCorpusRecords || []).map((record) => ({
    id: record.id,
    soninke: record.soninke,
    francais: record.french || "",
    categorie: record.type || "corpus",
    source: "Corpus validé du 22/12/2026",
    statut: record.translationMissing ? "forme_validee_traduction_absente" : "valide_par_referent_linguistique",
    isCandidate: false,
    isReferenceRecord: true,
    referenceType: record.type || "",
    translationMissing: Boolean(record.translationMissing),
    continuation: record.continuation || "",
    referenceNotes: record.notes || "",
    definition: record.type === "proverbe" ? (record.notes || "") : "",
    variantes: "",
  }));
  const existingSenses = new Set(state.entries.map((entry) =>
    normalizeLexicalKey(entry.soninke) + "|" + normalizeWord(entry.francais)
  ));
  const dictionaryEntries = [
    ...(state.entries || []),
    ...referenceItems.filter((entry) => {
      const key = normalizeLexicalKey(entry.soninke) + "|" + normalizeWord(entry.francais);
      if (existingSenses.has(key)) return false;
      existingSenses.add(key);
      return true;
    }),
  ];

  const results = dictionaryEntries
    .filter((entry) => {
      if (isExcludedForm(entry.soninke)) return false;
      const snk = normalizeWord(entry.soninke);
      const fr = normalizeWord(entry.francais);
      const variants = normalizeWord(entry.variantes || "");
      const extra = normalizeWord([
        entry.definition || "",
        entry.referenceNotes || "",
        entry.continuation || "",
      ].join(" "));
      const category = normalizeWord([entry.categorie || "", entry.referenceType || ""].join(" "));
      const isRecent = Boolean(entry.isReferenceRecord) || /2026-12-(18|19|22)/.test(entry.source || "");
      if (dictDirection === "recent" && !isRecent) return false;
      if (dictDirection === "snk") return !query || snk.includes(query) || variants.includes(query) || normalizeWord(entry.continuation || "").includes(query);
      if (dictDirection === "fr") return !query || fr.includes(query) || extra.includes(query) || category.includes(query);
      return !query || snk.includes(query) || fr.includes(query) || variants.includes(query) || extra.includes(query) || category.includes(query);
    })
    .sort((a, b) => {
      if (query) return scoreCorpusEntry(b, normalizeLexicalKey(query)) - scoreCorpusEntry(a, normalizeLexicalKey(query));
      if (dictDirection === "recent") {
        const priority = (entry) => {
          const category = normalizeWord(entry.categorie || entry.referenceType || "");
          if (category.includes("proverbe")) return 0;
          if (category.includes("devinette")) return 1;
          if (category.includes("expression")) return 2;
          if (category.includes("vocabulaire")) return 3;
          if (category.includes("salutation")) return 4;
          if (category.includes("conjugaison")) return 5;
          if (String(entry.source || "").includes("L57–L70")) return 6;
          if (String(entry.source || "").includes("Variantes régionales")) return 7;
          if (String(entry.source || "").includes("T–W")) return 8;
          if (String(entry.source || "").includes("Lot lexical fourni")) return 9;
          if (String(entry.source || "").includes("Mots soninké.docx")) return 10;
          return 11;
        };
        return priority(a) - priority(b) || normalizeWord(a.soninke).localeCompare(normalizeWord(b.soninke), "fr");
      }
      return normalizeWord(a.soninke).localeCompare(normalizeWord(b.soninke), "fr");
    })
    .slice(0, dictDirection === "recent" && !query ? 100 : MAX_DISPLAY);

  if (!results.length) {
    container.innerHTML = `<div class="dict-empty">Aucun résultat dans le corpus.</div>`;
    return;
  }

  container.innerHTML = results
    .map((e) => {
      const att = e.isCandidate
        ? { cls: "is-review", label: "À vérifier" }
        : e.isReferenceRecord
          ? { cls: "is-attested", label: e.translationMissing ? "Forme attestée · traduction non fournie" : "Validé dans le corpus" }
          : attestationOf(e.soninke);
      const audio = att.audio || findAudioInfo(e.soninke);
      const fav = isFavorite(e.soninke, e.francais);
      const type = e.soninke.split(/\s+/).length > 1 ? "phrase" : "mot";
      return `<div class="dict-card">
        <div class="dict-card-head">
          <h4 lang="snk">${esc(e.soninke)}</h4>
          <button type="button" class="audio-play-btn${audio ? "" : " audio-unavailable"}" data-audio-word="${esc(e.soninke)}" title="Écouter avec la voix de référence" aria-label="Écouter ${esc(e.soninke)}">${ICONS.speaker}</button>
          <button type="button" class="fav-toggle${fav ? " is-favorite" : ""}" data-fav-snk="${esc(e.soninke)}" data-fav-fr="${esc(e.francais)}" data-fav-type="${type}" aria-pressed="${fav ? "true" : "false"}" aria-label="Ajouter ${esc(e.soninke)} aux favoris">${fav ? ICONS.starFilled : ICONS.star}</button>
        </div>
        <div class="dict-translation">${e.translationMissing || !e.francais ? "Traduction non fournie" : esc(e.francais)}</div>
        ${e.definition ? `<div class="dict-definition">${e.isReferenceRecord && e.referenceType === "proverbe" ? "Explication : " : ""}${esc(e.definition)}${/a_clarifier/i.test(e.definitionStatut || "") ? " (glose à vérifier)" : ""}</div>` : ""}
        ${e.continuation ? `<div class="dict-definition">Suite transmise : ${esc(e.continuation)}</div>` : ""}
        ${e.isReferenceRecord && e.referenceType === "conjugaison" && e.referenceNotes ? `<div class="dict-definition">Temps : ${esc(e.referenceNotes)}</div>` : ""}
        ${e.isReferenceRecord && String(e.referenceType || "").startsWith("lexique-") && e.referenceNotes ? `<div class="dict-definition">Paradigme : ${esc(e.referenceNotes)}</div>` : ""}
        ${e.isReferenceRecord && e.referenceType === "salutation" && e.referenceNotes ? `<div class="dict-definition">Type : ${esc(e.referenceNotes)}</div>` : ""}
        <div class="dict-meta">
          <span class="pair-badge ${att.cls}">${att.label}</span>
          ${e.categorie ? `<span>${esc(String(e.categorie).replace(/_/g, " "))}</span>` : ""}
        </div>
      </div>`;
    })
    .join("");
}

// ── Sidebar Toggle ──
function openSidebar() {
  $("#sidebar").classList.add("open");
  $("#sidebar-overlay").classList.add("visible");
  $("#menu-btn")?.setAttribute("aria-expanded", "true");
  document.body.style.overflow = "hidden";
}

function closeSidebar() {
  $("#sidebar").classList.remove("open");
  $("#sidebar-overlay").classList.remove("visible");
  $("#menu-btn")?.setAttribute("aria-expanded", "false");
  document.body.style.overflow = "";
}

// ── Input Handling (Send button JAMAIS désactivé) ──
function clearInput() {
  const input = $("#message-input");
  input.value = "";
  autoResize(input);
  updateSendButton();
}

function autoResize(textarea) {
  textarea.style.height = "auto";
  textarea.style.height = Math.min(textarea.scrollHeight || 28, 180) + "px";
}

function updateSendButton() {
  const input = $("#message-input");
  const btn = $("#send-btn");
  if (!btn || !input) return;
  btn.disabled = false; // Toujours cliquable !
  btn.classList.add("enabled");
  btn.classList.toggle("loading", state.isGenerating);
}

// ── Copy to clipboard ──
async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand("copy");
      return true;
    } catch {
      return false;
    } finally {
      document.body.removeChild(textarea);
    }
  }
}

// ── Chargement unifié de TOUTES les données du dépôt ──
async function fetchTextSafe(url) {
  // Une ressource statique lente ou inaccessible ne doit pas bloquer indéfiniment
  // la disponibilité du corpus et les premières interactions de l'application.
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timeoutId = controller && typeof setTimeout === "function"
    ? setTimeout(() => controller.abort(), 10000)
    : null;
  try {
    // Les navigateurs doivent revalider les CSV publiés après une mise à jour ;
    // les tests Node conservent les chemins locaux sans chaîne de requête.
    const requestUrl = typeof window !== "undefined" &&
      /^https?:\/\//i.test(String(window.location?.href || "")) &&
      !/[?&]v=/.test(String(url))
      ? String(url) + (String(url).includes("?") ? "&" : "?") + "v=20261228-lexicon-deploy-2"
      : url;
    const r = controller
      ? await fetch(requestUrl, { signal: controller.signal })
      : await fetch(requestUrl);
    return r.ok ? await r.text() : "";
  } catch {
    return "";
  } finally {
    if (timeoutId !== null && typeof clearTimeout === "function") clearTimeout(timeoutId);
  }
}

async function fetchJsonSafe(url) {
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timeoutId = controller && typeof setTimeout === "function"
    ? setTimeout(() => controller.abort(), 10000)
    : null;
  try {
    const response = controller
      ? await fetch(url, { signal: controller.signal })
      : await fetch(url);
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  } finally {
    if (timeoutId !== null && typeof clearTimeout === "function") clearTimeout(timeoutId);
  }
}

function yieldToUi() {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => resolve());
    else if (typeof setTimeout === "function") setTimeout(resolve, 0);
    else resolve();
  });
}

// Métadonnées audio (manifestes, mémoire vocale) : chargées à la demande
// uniquement (lecture audio, panneau dictionnaire) ou en arrière-plan
// différé après le démarrage. Elles ne bloquent jamais le chat ni la
// recherche lexicale. Aucun fichier WAV n'est chargé ici.
async function ensureAudioMetadataLoaded() {
  if (state.audioMetadataLoaded) return;
  if (state.audioDataReady) return state.audioDataReady;
  const audioStartedAt = Date.now();
  state.audioDataReady = (async () => {
    const [manifestCsv, auditCsv, voiceMemoryPayload, unmappedAudioPayload, culturalAudioPayload, recoveredAudioPayload] = await Promise.all([
      fetchTextSafe(MANIFEST_URL),
      fetchTextSafe(AUDIO_AUDIT_URL),
      fetchJsonSafe(VOICE_MEMORY_URL),
      fetchJsonSafe("data/unmapped-audio.json"),
      fetchJsonSafe("data/cultural-audio.json"),
      fetchJsonSafe("data/voice-memory-recovered-2026-10-25.json"),
    ]);
  // 7. Indexation complète des 576 enregistrements WAV du référent
  if (manifestCsv && auditCsv) {
    const manifest = parseCSV(manifestCsv, ",");
    const audit = parseCSV(auditCsv, ",");
    const successful = new Set(
      audit.filter((row) => ["copied_from_source", "already_present"].includes(row.status)).map((row) => row.id)
    );
    const entryBySnk = new Map();
    for (const e of state.entries) {
      const k = normalizeAudioKey(e.soninke);
      if (k && !entryBySnk.has(k)) entryBySnk.set(k, e);
    }

    const audioList = [];
    for (const row of manifest) {
      if (!successful.has(row.id) || !row.text) continue;
      const url = `audio/${encodeURIComponent(row.id)}.wav`;
      const key = normalizeAudioKey(row.text);
      const ortho = normalizeSoninkeOrtho(row.text);
      const matchedEntry = entryBySnk.get(key);
      const info = {
        id: row.id,
        text: row.text,
        url,
        francais: matchedEntry ? matchedEntry.francais : (/phrase de test/i.test(row.source || "") ? "Phrase audio validée par le référent" : ""),
      };
      audioList.push(info);
      if (!state.audioByWord.has(key)) state.audioByWord.set(key, info);
      registerAudioOrtho(ortho, info);

      // Relier les formes fléchies enregistrées (ex. diambe-ye, dugu-nde, lemine ke, maro ke) à leur racine
      const stem = key.replace(/-(nde|ye|ŋe)$/, "").split(/\s+/)[0];
      if (stem && stem !== key) {
        if (!state.relatedAudioByStem.has(stem)) state.relatedAudioByStem.set(stem, []);
        state.relatedAudioByStem.get(stem).push(info);
      }
    }
    state.audioList = audioList;
  }
  await yieldToUi();
  // 7 bis. Audios culturels : proverbes, expressions et devinettes du lot validé.
  // La validation de prononciation est indépendante du statut documentaire du texte.
  if (Array.isArray(culturalAudioPayload?.items)) {
    for (const item of culturalAudioPayload.items) {
      if (!item || !item.text || !item.audio_file || item.audio_status !== "pronunciation_validated_by_user") continue;
      const key = normalizeAudioKey(item.text);
      if (!key) continue;
      const info = {
        id: item.id,
        text: item.text,
        url: item.audio_file,
        francais: item.french || "",
        category: item.category || "culture",
        cultural: true,
        textStatus: item.text_status || "candidate_unverified",
        pronunciationValidated: true,
      };
      state.audioList.push(info);
      if (!state.audioByWord.has(key)) state.audioByWord.set(key, info);
      const ortho = normalizeSoninkeOrtho(item.text);
      registerAudioOrtho(ortho, info);
    }
  }
  console.info("[SoninkeGPT startup] cultural audio indexed", state.audioList.filter((item) => item.cultural).length);
  console.info("[SoninkeGPT startup] manifest audio indexed", state.audioByWord.size, Math.round(Date.now() - audioStartedAt), "ms");

  await yieldToUi();
  // Index secondaire par forme normalisée pour rattacher les audios en O(1).
  const entriesByWord = new Map();
  for (const entry of state.entries) {
    const key = normalizeAudioKey(entry.soninke);
    if (key && !entriesByWord.has(key)) entriesByWord.set(key, entry);
  }

  // 8. Audios générés : dès qu'un WAV est présent dans le manifeste de mémoire,
  // il est intégré à l'index de lecture et à la liste Lexique & Audios.
  try {
    const memory = voiceMemoryPayload || {};
    const recoveredAudioItems = Array.isArray(recoveredAudioPayload?.audio) ? recoveredAudioPayload.audio : [];
    if (memory || recoveredAudioItems.length) {
      const audioUrlSet = new Set(state.audioList.map((audio) => audio.url));
      let voiceMemoryItemCount = 0;
      // Les lots validés archivés séparément complètent le manifeste principal
      // sans le réécrire ni écraser les enregistrements déjà conservés.
      const allVoiceMemoryItems = [
        ...(Array.isArray(memory.audio) ? memory.audio : []),
        ...recoveredAudioItems,
      ];
      for (const item of allVoiceMemoryItems) {
        if ((++voiceMemoryItemCount % 1500) === 0) await yieldToUi();
        if (!item || !item.text || !item.url) continue;
        const key = normalizeAudioKey(item.text);
        const ortho = normalizeSoninkeOrtho(item.text);
        if (!key) continue;
        const matchedEntry = entriesByWord.get(key) || null;
        const validatedPronoun = matchedEntry &&
          matchedEntry.categorie === "pronom_personnel" &&
          /valide_par_referent_linguistique/.test(matchedEntry.statut || "");
        const info = {
          ...item,
          francais: validatedPronoun ? matchedEntry.francais : (item.francais || (matchedEntry ? matchedEntry.francais : "")),
          generated: String(item.url).startsWith("audio/generated/"),
        };
        const previous = state.audioByWord.get(key);
        const incomingDate = Date.parse(info.validation_date || info.date_validation_prononciation || "");
        const previousDate = Date.parse(previous?.validation_date || previous?.date_validation_prononciation || "");
        // Le fichier validé le plus récent devient la lecture par défaut, sans supprimer
        // les anciens enregistrements : chaque URL reste visible dans l'explorateur.
        if (!previous || (incomingDate && (!previousDate || incomingDate > previousDate))) {
          state.audioByWord.set(key, info);
        }
        registerAudioOrtho(ortho, info);
        if (!audioUrlSet.has(info.url)) { audioUrlSet.add(info.url); state.audioList.push(info); }
        const stem = key.replace(/-(nde|ye|ŋe)$/, "").split(/\s+/)[0];
        if (stem && stem !== key) {
          if (!state.relatedAudioByStem.has(stem)) state.relatedAudioByStem.set(stem, []);
          state.relatedAudioByStem.get(stem).push(info);
        }
      }
    }
  } catch { /* Le corpus original reste disponible hors ligne. */ }

  // 8 bis. WAV conservés sans correspondance lexicale : les rendre écoutables
  // dans l’onglet audio sans leur attribuer artificiellement un mot soninké.
  try {
    const unmapped = unmappedAudioPayload;
    if (unmapped) {
      for (const item of (Array.isArray(unmapped) ? unmapped : [])) {
        if (!item || !item.text || !item.url) continue;
        const key = normalizeAudioKey(item.text);
        if (!key || state.audioByWord.has(key)) continue;
        state.audioByWord.set(key, item);
        state.audioList.push(item);
      }
    }
  } catch { /* Les entrées lexicales déjà disponibles restent utilisables. */ }

  // 9. Voix de référence : source unique de tous les contenus audio
  try {
    const memory = voiceMemoryPayload;
    if (memory) {
      state.referenceVoice = {
        model: memory.model || "",
        references: Array.isArray(memory.references) ? memory.references : [],
        count: state.audioByWord.size,
      };
    }
  } catch {}
  state.referenceVoice.count = state.audioByWord.size;

  // 10. Variantes graphiques reliées à l'enregistrement de référence de leur lemme
  for (const entry of state.entries) {
    const info = findAudioInfo(entry.soninke);
    if (!info) continue;
    for (const variant of String(entry.variantes || "").split(/[;,|]/)) {
      const key = normalizeAudioKey(variant);
      if (!key || state.audioByWord.has(key) || state.audioByVariant.has(key)) continue;
      state.audioByVariant.set(key, info);
    }
  }
  state.audioMetadataLoaded = true;
    await buildAttestationIndexesChunked();
    updateCorpusStatus();
    // Les réponses déjà affichées avant le chargement différé reçoivent leurs
    // boutons audio actifs dès que l'index de référence est prêt.
    if (state.activeConversationId) renderMessages();
    console.info("[SoninkeGPT startup] audio metadata ready", state.audioByWord.size, Math.round(Date.now() - audioStartedAt), "ms");
  })();
  return state.audioDataReady;
}

async function loadAllData() {
  const startupStartedAt = Date.now();
  console.info("[SoninkeGPT startup] begin");
  // Le lexique principal est le minimum requis pour répondre utilement.
  // Le rendre disponible dès son chargement évite de bloquer la première
  // question sur les 26 ressources documentaires et audio secondaires.
  const baseCsvPromise = fetchTextSafe(DATA_URL);
  let baseRowsCache = null;
  state.coreDataReady = baseCsvPromise.then((coreCsv) => {
    const rows = parseCSV(coreCsv, ";");
    baseRowsCache = rows;
    state.entries = rows.filter(row => row.soninke && row.francais).map(row => ({
      id: row.id || uid(),
      soninke: String(row.soninke).trim(),
      francais: String(row.francais).trim(),
      english: row.english || "",
      categorie: row.categorie || "",
      source: row.source || "",
      statut: row.statut || "",
      variantes: row.variantes || "",
      exemple_original: row.exemple_original || "",
      definition: row.definition || "",
      definitionStatut: row.definition_statut || "",
      synonymes_fr: row.synonymes_fr || "",
      isCandidate: /(?:a_verifier|a_clarifier)/i.test(row.statut || ""),
    }));
    console.info("[SoninkeGPT startup] core lexicon ready", state.entries.length, Math.round(Date.now() - startupStartedAt), "ms");
    return coreCsv;
  });
  const [
    baseCsv,
    candidatesCsv,
    documentCandidatesCsv,
    documentCollisionsCsv,
    regionalVariantsCsv,
    l57l70Csv,
    lot18CandidatesCsv,
    ethnoAttestationsCsv,
    researchLexicalCsv,
    headFaceCsv,
    samplesJsonl,
    fiche1Csv,
    fiche4Csv,
    revueCsv,
    renvoisCsv,
    homonymsCsv,
    pronounsCsv,
    validatedListCsv,
    numerationCsv,
    guardPayload,
    grammarPayload,
    referenceCorpusPayload,
  ] = await Promise.all([
    baseCsvPromise,
    fetchTextSafe(CANDIDATES_URL),
    fetchTextSafe(DOCUMENT_CANDIDATES_URL),
    fetchTextSafe(DOCUMENT_COLLISIONS_URL),
    fetchTextSafe(REGIONAL_VARIANTS_URL),
    fetchTextSafe(L57_L70_URL),
    fetchTextSafe(LOT18_CANDIDATES_URL),
    fetchTextSafe(ETHNO_ATTESTATIONS_URL),
    fetchTextSafe(RESEARCH_LEXICAL_URL),
    fetchTextSafe(HEAD_FACE_URL),
    fetchTextSafe(SAMPLES_URL),
    fetchTextSafe(FICHE_VAL_1_URL),
    fetchTextSafe(FICHE_VAL_4_URL),
    fetchTextSafe(REVUE_DICT_URL),
    fetchTextSafe(RENVOIS_URL),
    fetchTextSafe(HOMONYMS_URL),
    fetchTextSafe(PRONOUNS_URL),
    fetchTextSafe(VALIDATED_LIST_URL),
    fetchTextSafe(NUMERATION_URL),
    fetchJsonSafe(GUARD_URL),
    fetchJsonSafe("data/grammaire/grammar-retrieval.json"),
    fetchJsonSafe(REFERENCE_CORPUS_URL),
  ]);
  if (typeof window !== "undefined" && typeof window.setTimeout === "function") {
    await new Promise(resolve => window.setTimeout(resolve, 0));
  }
  console.info("[SoninkeGPT startup] resources loaded", Math.round(Date.now() - startupStartedAt), "ms");

  state.referenceCorpus = referenceCorpusPayload && referenceCorpusPayload.metadata?.status === "validated_by_corpus_owner"
    ? referenceCorpusPayload : null;
  state.referenceCorpusRecords = flattenValidatedReferenceCorpus(state.referenceCorpus);
  state.documentCollisionRecords = parseCSV(documentCollisionsCsv, ";");
  state.ethnoAttestationRecords = parseCSV(ethnoAttestationsCsv, ";");
  state.researchLexicalRecords = parseCSV(researchLexicalCsv, ";");

  const seenHeadwords = new Set();
  const seenVariants = new Set();
  const entries = [];
  // Index lexical keys while entries are added. Repeated linear scans here
  // made startup quadratic as the validated corpus grew.
  const entriesByLexicalKey = new Map();
  const entriesByHeadword = new Map();
  const findEntryByLexicalKey = (key) => entriesByLexicalKey.get(key) || null;
  const pushEntry = (entry, { checkVariants = true, allowHomonyms = false } = {}) => {
    const snk = String(entry.soninke || "").trim();
    const fr = String(entry.francais || "").trim();
    if (!snk || !fr) return;
    const snkKey = normalizeLexicalKey(snk);
    if (!snkKey) return;
    if (!allowHomonyms && seenHeadwords.has(snkKey)) return;
    if (!allowHomonyms && checkVariants && seenVariants.has(snkKey)) return;
    seenHeadwords.add(snkKey);
    const normalizedEntry = { ...entry, soninke: snk, francais: fr };
    entries.push(normalizedEntry);
    if (!entriesByLexicalKey.has(snkKey)) entriesByLexicalKey.set(snkKey, normalizedEntry);
    if (!entriesByHeadword.has(snkKey)) entriesByHeadword.set(snkKey, []);
    entriesByHeadword.get(snkKey).push(normalizedEntry);
  };

  // 1. Lexique principal de référence.
  // Une entrée explicitement validée ne doit pas être écartée parce qu'un
  // candidat ou un autre sens du même lemme est déjà présent : fusionner le
  // même sens, conserver séparément les acceptions distinctes.
  const isExplicitlyValidatedLexicalStatus = (status) =>
    /(?:^|[;|,])\s*(?:valide_par_referent_linguistique|valide_par_referent|validation_referent_utilisateur)\s*(?:$|[;|,])/i.test(String(status || ""));
  const baseRows = baseRowsCache || parseCSV(baseCsv, ";");
  for (let baseRowIndex = 0; baseRowIndex < baseRows.length; baseRowIndex++) {
    const row = baseRows[baseRowIndex];
    if (baseRowIndex > 0 && baseRowIndex % 1500 === 0) await yieldToUi();
    const incoming = {
      id: row.id || uid(),
      soninke: row.soninke,
      francais: row.francais,
      english: row.english || "",
      categorie: row.categorie,
      source: row.source,
      statut: row.statut,
      variantes: row.variantes,
      exemple_original: row.exemple_original,
      definition: row.definition || "",
      definitionStatut: row.definition_statut || "",
      // Synonymes français uniquement s'ils sont explicitement fournis dans le lexique.
      synonymes_fr: row.synonymes_fr || "",
      isCandidate: /(?:a_verifier|a_clarifier)/i.test(row.statut || ""),
    };
    const lexicalKey = normalizeLexicalKey(incoming.soninke);
    const sameHeadword = entriesByHeadword.get(lexicalKey) || [];
    if (isExplicitlyValidatedLexicalStatus(incoming.statut) && sameHeadword.length) {
      const sameSense = sameHeadword.find((entry) =>
        normalizeWord(entry.francais) === normalizeWord(incoming.francais)
      );
      if (sameSense) {
        const mergedVariants = [
          ...String(sameSense.variantes || "").split(/[;,|]/),
          ...String(incoming.variantes || "").split(/[;,|]/),
        ].map((value) => String(value || "").trim()).filter(Boolean);
        const uniqueVariants = [...new Map(
          mergedVariants.map((value) => [normalizeLexicalKey(value), value])
        ).values()];
        Object.assign(sameSense, incoming, {
          id: sameSense.id || incoming.id,
          variantes: uniqueVariants.join("; "),
          isCandidate: false,
        });
      } else {
        pushEntry(incoming, { checkVariants: false, allowHomonyms: true });
      }
    } else {
      // Les lignes intégrées depuis les registres ETHNO/RES restent distinctes lorsqu’elles portent des sens différents.
      // Les doublons exacts ont déjà été rapprochés dans le fichier central, sans effacer leurs provenances.
      const isCentralResearchRecord = /^SNK-(?:ETH|RES)-\d+$/.test(String(incoming.id || ""));
      pushEntry(incoming, { checkVariants: false, allowHomonyms: isCentralResearchRecord });
    }
  }
  for (const e of entries) {
    for (const v of String(e.variantes || "").split(/[;,|]/)) {
      const vk = normalizeLexicalKey(v);
      if (vk) seenVariants.add(vk);
    }
  }

  await yieldToUi();
  // 1 bis. Variantes régionales confirmées par le référent (Sénégal/Mali).
  // Les formes sont ajoutées comme variantes explicites et leurs gloses
  // françaises comme synonymes uniquement lorsqu'elles ont été fournies.
  for (const row of parseCSV(regionalVariantsCsv, ";")) {
    const soninke = String(row.soninke || "").trim();
    if (!soninke) continue;
    const lexicalKey = normalizeLexicalKey(soninke);
    const sameHeadword = entriesByHeadword.get(lexicalKey) || [];
    const existing = sameHeadword[0] || null;
    if (existing) {
      const variants = [
        ...String(existing.variantes || "").split(/[;,|]/),
        ...String(row.variantes || "").split(/[;,|]/),
      ].map(value => String(value || "").trim()).filter(Boolean);
      const uniqueVariants = [...new Map(
        variants.map(value => [normalizeLexicalKey(value), value])
      ).values()];
      const synonyms = [
        ...String(existing.synonymes_fr || "").split(/[;,|]/),
        ...String(row.synonymes_fr || "").split(/[;,|]/),
      ].map(value => String(value || "").trim()).filter(Boolean);
      const uniqueSynonyms = [...new Map(
        synonyms.map(value => [normalizeWord(value), value])
      ).values()];
      Object.assign(existing, {
        variantes: uniqueVariants.join("; "),
        synonymes_fr: uniqueSynonyms.join("; "),
        source: [...new Set([existing.source, row.source].filter(Boolean))].join(" | "),
        statut: row.statut || existing.statut,
        isCandidate: false,
      });
    } else {
      pushEntry({
        id: row.id || uid(),
        soninke,
        francais: String(row.francais || "").trim(),
        categorie: row.categorie || "",
        source: row.source || "",
        statut: row.statut || "a_verifier",
        variantes: row.variantes || "",
        synonymes_fr: row.synonymes_fr || "",
        isCandidate: /a_verifier/i.test(row.statut || ""),
      }, { checkVariants: false, allowHomonyms: true });
    }
  }

  // 1 ter. Lot lexical L57–L70 fourni par le référent le 19 décembre.
  // Les 138 lignes explicitement validées deviennent consultables comme telles ;
  // les lignes fournies sans validation explicite restent consultables comme candidates.
  for (const row of parseCSV(l57l70Csv, ",")) {
    const soninke = String(row.soninke || "").trim();
    const francais = String(row.francais || "").trim();
    if (!soninke || !francais) continue;
    const incomingGloss = normalizeWord(francais);
    const validated = /^(?:valide_par_referent|valide_par_referent_linguistique)$/i
      .test(String(row.validation_status || "").trim());
    const key = normalizeLexicalKey(soninke);
    const sameHeadword = entriesByHeadword.get(key) || [];
    const sameSense = sameHeadword.find(entry =>
      normalizeWord(entry.francais) === normalizeWord(francais)
    );
    const sameSynonym = sameHeadword.find(entry =>
      String(entry.synonymes_fr || "").split(/[;,|]/)
        .some(value => normalizeWord(value) === normalizeWord(francais))
    );
    // Une forme fournie et validée reste une entrée consultable à part entière.
    // Ne jamais la fusionner uniquement parce qu'une source externe la cite
    // comme variante : les relations confirmées sont gérées par le registre dédié.
    const incomingSource = "Lot lexical L57–L70 fourni par le référent — 2026-12-19";
    const note = String(row.notes || "");
    const appendNote = (entry) => {
      const notes = [entry.exemple_original, note].filter(Boolean);
      entry.exemple_original = [...new Set(notes)].join("\n");
      entry.source = [...new Set([entry.source, incomingSource].filter(Boolean))].join(" | ");
      if (validated) {
        entry.statut = "valide_par_referent";
        entry.isCandidate = false;
      }
    };
    const appendFrenchSynonym = (entry, value) => {
      const synonyms = [
        ...String(entry.synonymes_fr || "").split(/[;,|]/),
        String(value || "").trim(),
      ].filter(Boolean);
      entry.synonymes_fr = [...new Map(
        synonyms.map(value => [normalizeWord(value), value])
      ).values()].join("; ");
    };

    // Tanpi : la validation du référent confirme explicitement les deux
    // emplois. Traiter ce cas avant le raccourci sameSynonym pour que la
    // relation soit toujours enregistrée sur la fiche « Se fatiguer ».
    if (soninke.toLocaleLowerCase("fr") === "tanpi" && validated && /deux emplois/i.test(note)) {
      const canonicalTanpi = sameSense ||
        sameHeadword.find(entry => /se fatiguer/i.test(entry.francais)) ||
        sameHeadword.find(entry => /être fatigué/i.test(entry.francais));
      if (canonicalTanpi) {
        if (!/se fatiguer/i.test(canonicalTanpi.francais)) {
          canonicalTanpi.francais = francais;
        }
        appendFrenchSynonym(canonicalTanpi, "Être fatigué");
        appendNote(canonicalTanpi);
        continue;
      }
    }

    if (sameSynonym && validated) {
      appendNote(sameSynonym);
      continue;
    }

    if (sameSense) {
      appendNote(sameSense);
      continue;
    }

    // Confirmations de sens déjà représentés dans le lexique : enrichir la
    // fiche existante au lieu de créer une fausse acception supplémentaire.
    let mergeTarget = null;
    const formKey = soninke.toLocaleLowerCase("fr");
    if (!["barama", "betu", "boore", "buusu"].includes(formKey) && validated) {
      mergeTarget = sameHeadword.find(entry => {
        const existingGloss = normalizeWord(entry.francais);
        return existingGloss && incomingGloss &&
          (existingGloss.includes(incomingGloss) || incomingGloss.includes(existingGloss));
      }) || null;
    }
    if (formKey === "tawo") {
      mergeTarget = sameHeadword.find(entry => /échauffer/i.test(entry.francais));
    } else if (formKey === "taballe") {
      mergeTarget = sameHeadword.find(entry => /grand tambour de cérémonie/i.test(entry.francais));
    } else if (formKey === "timi") {
      mergeTarget = sameHeadword.find(entry => /jouer.*instrument/i.test(entry.francais));
    } else if (formKey === "toxo") {
      mergeTarget = sameHeadword.find(entry => /prénom|nom d'une personne|nom individuel/i.test(entry.francais));
    } else if (formKey === "bange" || formKey === "bagandi") {
      mergeTarget = sameHeadword.find(entry => entry.isCandidate || /a_verifier|candidate/i.test(entry.statut || ""));
    }

    if (mergeTarget && validated) {
      const synonym = formKey === "tawo"
        ? francais.split("(")[0].trim()
        : formKey === "timi"
          ? francais.split("(")[0].trim()
          : formKey === "taballe"
            ? ""
            : francais;
      if (synonym && normalizeWord(synonym) !== normalizeWord(mergeTarget.francais)) {
        appendFrenchSynonym(mergeTarget, synonym);
      }
      appendNote(mergeTarget);
      if (formKey === "tawo") {
        // Une ancienne source externe rattache aussi « tawo » à « tewo ».
        // Le référent a confirmé le sens de Tawo, mais pas cette équivalence :
        // conserver la trace candidate de tewo sans faire remonter sa glose
        // comme une seconde fiche de Tawo.
        for (const externalEntry of entries) {
          if (externalEntry === mergeTarget) continue;
          const variants = String(externalEntry.variantes || "").split(/[;,|]/)
            .map(value => String(value || "").trim()).filter(Boolean);
          const hasTawoVariant = variants.some(value =>
            normalizeLexicalKey(value) === normalizeLexicalKey("tawo")
          );
          if (!hasTawoVariant || !/avoir chaud|être chaud/i.test(externalEntry.francais || "")) continue;
          externalEntry.variantes = variants
            .filter(value => normalizeLexicalKey(value) !== normalizeLexicalKey("tawo"))
            .join("; ");
          externalEntry.exemple_original = [
            externalEntry.exemple_original,
            "Arbitrage en attente : la source externe rattache « tawo » à cette forme, mais cette variante n'est pas utilisée pour la recherche directe après confirmation distincte du référent pour Tawo. La ligne source reste conservée."
          ].filter(Boolean).join("\n");
        }
      }
      continue;
    }

    pushEntry({
      id: row.candidate_id || uid(),
      soninke,
      francais,
      categorie: row.categorie_proposee || "",
      source: incomingSource,
      statut: validated ? "valide_par_referent" : "candidat_l57_l70_a_verifier",
      variantes: "",
      exemple_original: note,
      isCandidate: !validated,
    }, { checkVariants: false, allowHomonyms: true });
  }
  
  // 1 quater. Lot lexical fourni le 18 décembre : les 69 formes sont confirmées par le référent.
  // Les formes, sens et variantes restent distincts sans rattachement phonétique automatique.
  const exactSourceForm = value => String(value || "").normalize("NFC").trim().toLocaleLowerCase("fr");
  for (const row of parseCSV(lot18CandidatesCsv, ",")) {
    const soninke = String(row.soninke || "").trim();
    const francais = String(row.francais || "").trim();
    if (!soninke || !francais) continue;
    const duplicate = (entriesByHeadword.get(normalizeLexicalKey(soninke)) || []).find(entry =>
      exactSourceForm(entry.soninke) === exactSourceForm(soninke) &&
      normalizeWord(entry.francais) === normalizeWord(francais)
    );
    if (duplicate) continue;
    pushEntry({
      id: row.candidate_id || uid(),
      soninke,
      francais,
      categorie: row.categorie_proposee || "",
      english: row.english || "",
      source: "Lot lexical fourni par le référent — 2026-12-18; validation explicite du référent — 2026-12-27",
      statut: row.validation_status || "a_verifier",
      variantes: "",
      // Les notes d’arbitrage restent dans le registre; elles ne sont pas des exemples de langue.
      exemple_original: "",
      isCandidate: /(?:a_verifier|a_clarifier)/i.test(row.validation_status || ""),
    }, { checkVariants: false, allowHomonyms: true });
  }

  // 1 quater bis. Attestations directes du référent — ethnobotanique, pêche et savoir-faire.
  // Les formes sont recherchables ; les homonymes et sens multiples restent séparés.
  // Aucun audio ni exemple de phrase n'est créé par cet import.
  for (const row of [...state.ethnoAttestationRecords, ...state.researchLexicalRecords]) {
    const soninke = String(row.soninke || "").trim();
    const francais = String(row.francais || "").trim();
    if (!soninke || !francais) continue;
    const key = normalizeLexicalKey(soninke);
    const sameHeadwordEntries = entriesByHeadword.get(key) || [];
    const existingHeadword = sameHeadwordEntries[0] || null;
    const unresolvedCollision = /nom de plante non identifié/i.test(francais) && Boolean(existingHeadword);
    const sameSense = sameHeadwordEntries.find(entry =>
      normalizeWord(entry.francais) === normalizeWord(francais)
    ) || sameHeadwordEntries.find(entry => {
      const existingGloss = normalizeWord(entry.francais);
      const incomingGloss = normalizeWord(francais);
      const form = normalizeLexicalKey(soninke);
      // Ces rapprochements sont sémantiques et documentés, pas phonétiques :
      // taxaye = feuilles de baobab moulues/pilées ; lenburu = orange ;
      // mollé = haricot/niébé ; xande = quinquéliba / Combretum micranthum.
      if (form === "taxaye") return /baobab/.test(existingGloss) && /feuilles?/.test(existingGloss) && /baobab/.test(incomingGloss) && /feuilles?/.test(incomingGloss);
      if (form === "lenburu") return /orange/.test(existingGloss) && /orange/.test(incomingGloss);
      if (form === "mollé") return /haricot|niebe/.test(existingGloss) && /haricot|niebe/.test(incomingGloss);
      if (form === "xande") return /quinqueliba|kinkeliba/.test(existingGloss) && /combretum micranthum/.test(incomingGloss);
      if (unresolvedCollision) return true;
      return false;
    });
    const incomingSource = String(row.source || "Attestation directe du référent");
    const note = String(row.notes || "");
    if (sameSense) {
      sameSense.source = [...new Set([sameSense.source, incomingSource].filter(Boolean))].join(" | ");
      sameSense.exemple_original = [...new Set([sameSense.exemple_original, note].filter(Boolean))].join("\n");
      if (!unresolvedCollision && /^valide_par_referent$/i.test(String(row.statut || ""))) {
        sameSense.statut = "valide_par_referent";
        sameSense.isCandidate = false;
      }
      if (!unresolvedCollision && normalizeWord(sameSense.francais) !== normalizeWord(francais)) {
        const synonyms = [...String(sameSense.synonymes_fr || "").split(/[;,|]/), francais]
          .map(value => String(value || "").trim()).filter(Boolean);
        sameSense.synonymes_fr = [...new Map(synonyms.map(value => [normalizeWord(value), value])).values()].join("; ");
      }
      if (!sameSense.english && row.english) sameSense.english = row.english;
      continue;
    }
    pushEntry({
      id: row.candidate_id || uid(),
      soninke,
      francais,
      english: row.english || "",
      categorie: row.categorie || "",
      source: incomingSource,
      statut: row.statut || "a_verifier",
      variantes: row.variantes || "",
      exemple_original: note,
      isCandidate: !/^valide_par_referent$/i.test(String(row.statut || "")),
    }, { checkVariants: false, allowHomonyms: true });
  }

  await yieldToUi();
  // 1 quinquies. Import documentaire du 18 décembre : conserver les 486 entrées
  // candidates séparément des validations, sans écraser un sens déjà connu.
  for (const row of parseCSV(documentCandidatesCsv, ";")) {
    const soninke = String(row.soninke || "").trim();
    const francais = String(row.francais || "").trim();
    if (!soninke || !francais) continue;
    const lexicalKey = normalizeLexicalKey(soninke);
    const sameSense = (entriesByHeadword.get(lexicalKey) || []).find((entry) =>
      normalizeWord(entry.francais) === normalizeWord(francais)
    );
    if (sameSense) continue;
    pushEntry({
      id: row.id || row.source_id || uid(),
      soninke,
      francais,
      categorie: row.categorie || "",
      source: row.source || "Mots soninké.docx — 2026-12-18",
      statut: row.statut || "candidat_document_a_verifier",
      variantes: row.variantes || "",
      exemple_original: row.exemple_original || "",
      definition: row.definition || "",
      definitionStatut: row.definition_statut || "",
      isCandidate: true,
    }, { checkVariants: false, allowHomonyms: true });
  }

  // 2. Lot Tête & Visage
  for (const row of parseCSV(headFaceCsv, ",")) {
    pushEntry({
      id: row.id || uid(),
      soninke: row.soninke,
      francais: row.francais,
      categorie: "partie_du_corps",
      source: row.source_lexicale,
      statut: row.statut_lexical,
      variantes: "",
      exemple_original: row.notes || "",
      isCandidate: /a_verifier/i.test(row.statut_lexical || ""),
    });
  }

  await yieldToUi();
  // 3. Fiches de validation du référent
  for (const csvText of [fiche1Csv, fiche4Csv]) {
    for (const row of parseCSV(csvText, ";")) {
      const soninke = (row.lemme_corrige || row.lemme || "").replace(/\d+$/, "").trim();
      const francais = (row.traduction_fr_confirmee || row.glose_extraite_automatiquement || "").trim();
      if (soninke && francais) {
        pushEntry({
          id: `FICHE-${row.paragraphe_source || uid()}`,
          soninke,
          francais,
          categorie: "",
          source: row.source || "Fiche validation référent",
          statut: row.decision || "valide_par_referent",
          variantes: row.variante || "",
          exemple_original: row.texte_source_complet || "",
          isCandidate: !/valid/i.test(row.decision || ""),
        });
      }
    }
  }

  // 4. Revue d'enrichissement & renvois du dictionnaire soninké
  for (const row of parseCSV(revueCsv, ";")) {
    const soninke = (row.lemme || "").replace(/\d+$/, "").trim();
    const francais = (row.glose_extraite_automatiquement || row.traductions_projet_existantes || "").replace(/^"+|"+$/g, "").trim();
    if (soninke && francais) {
      pushEntry({
        id: `REV-${row.paragraphe_source || uid()}`,
        soninke,
        francais,
        categorie: "",
        source: row.source || "Dictionnaire soninké",
        statut: row.statut || "a_verifier",
        variantes: row.variante || "",
        exemple_original: row.texte_source || "",
        isCandidate: true,
      });
    }
  }

  for (const row of parseCSV(renvoisCsv, ";")) {
    const soninke = (row.lemme_source || "").replace(/\d+$/, "").trim();
    const francais = (row.glose_extraite || "").trim();
    if (soninke && francais) {
      pushEntry({
        id: `RENV-${row.paragraphe_source || uid()}`,
        soninke,
        francais,
        categorie: "",
        source: row.source || "Renvoi dictionnaire",
        statut: "a_verifier",
        variantes: row.variante_source || "",
        exemple_original: row.texte_source_complet || "",
        isCandidate: true,
      });
    }
  }

  await yieldToUi();
  // 5. Candidats externes (jours de la semaine, pronoms, formes tonales CNRS, Soninkara, Dicosoninke)
  for (const row of parseCSV(candidatesCsv, ",")) {
    pushEntry({
      id: row.candidate_id || uid(),
      soninke: row.soninke,
      francais: row.francais,
      categorie: "",
      source: row.source_url,
      statut: row.validation_status || "a_verifier",
      variantes: "",
      exemple_original: row.notes || "",
      isCandidate: true,
    });
  }

  // 6. Homonymes explicitement arbitrés : garder chaque sens distinct, même à clé normalisée identique.
  for (const row of parseCSV(homonymsCsv, ";")) {
    pushEntry({
      id: row.id,
      soninke: row.soninke,
      francais: row.francais,
      categorie: row.categorie,
      source: row.source,
      statut: row.statut,
      variantes: row.variantes || "",
      exemple_original: row.exemple_original || "",
      definition: row.definition || "",
      definitionStatut: row.definition_statut || "",
      isCandidate: false,
    }, { checkVariants: false, allowHomonyms: true });
  }

  // 7. Pronoms personnels explicitement validés par le référent linguistique.
  // Mettre à jour la glose du lemme existant sans créer de doublon; ajouter les formes absentes.
  for (const row of parseCSV(pronounsCsv, ";")) {
    const key = normalizeLexicalKey(row.soninke || "");
    const soninke = String(row.soninke || "").trim();
    const francais = String(row.francais || "").trim();
    if (!key || !soninke || !francais) continue;
    const existing = findEntryByLexicalKey(key);
    const validated = {
      categorie: "pronom_personnel",
      source: row.source || "Validation explicite du référent linguistique",
      statut: "valide_par_referent_linguistique",
      isCandidate: false,
    };
    if (existing) {
      Object.assign(existing, validated, { soninke, francais });
    } else {
      pushEntry({
        id: row.id || uid(), soninke, francais, ...validated,
        variantes: row.variantes || "",
        exemple_original: row.exemple_original || "",
        definition: row.definition || "",
        definitionStatut: row.definition_statut || "",
      }, { checkVariants: false });
    }
  }

  await yieldToUi();
  // 8. Liste lexicale validée par le référent, après contrôle des doublons du lexique de base.
  // Met à jour les candidats de même forme; conserve les homonymes déjà validés en ajoutant le sens distinct.
  for (const row of parseCSV(validatedListCsv, ";")) {
    const key = normalizeLexicalKey(row.soninke || "");
    const soninke = String(row.soninke || "").trim();
    const francais = String(row.francais || "").trim();
    if (!key || !soninke || !francais) continue;
    const existing = findEntryByLexicalKey(key);
    const validated = {
      categorie: row.categorie || (existing ? existing.categorie : "") || "",
      source: row.source || "Liste lexicale validée par le référent linguistique",
      statut: "valide_par_referent_linguistique",
      isCandidate: false,
    };
    const entry = {
      id: row.id || uid(), soninke, francais, ...validated,
      variantes: row.variantes || "",
      exemple_original: row.exemple_original || "",
      definition: row.definition || "",
      definitionStatut: row.definition_statut || "",
    };
    if (existing && (existing.isCandidate || row.variantes || normalizeLexicalKey(existing.francais) === normalizeLexicalKey(francais))) {
      const mergedVariants = [
        ...String(existing.variantes || "").split(/[;,|]/),
        ...String(row.variantes || "").split(/[;,|]/),
      ].map((variant) => String(variant || "").trim()).filter(Boolean);
      const uniqueVariants = [...new Map(mergedVariants.map((variant) => [normalizeLexicalKey(variant), variant])).values()];
      Object.assign(existing, entry, {
        id: existing.id || entry.id,
        variantes: uniqueVariants.join("; "),
      });
    } else if (existing) {
      pushEntry(entry, { checkVariants: false, allowHomonyms: true });
    } else {
      pushEntry(entry, { checkVariants: false });
    }
  }

  // 9. Numération cardinale confirmée par le référent (variantes conservées).
  // Le comptage monétaire reste distinct et n'est pas importé dans cette table.
  for (const row of parseCSV(numerationCsv, ";")) {
    const soninke = String(row.soninke || "").trim();
    const francais = String(row.francais || "").trim();
    if (!soninke || !francais) continue;
    const key = normalizeLexicalKey(soninke);
    if (!key) continue;
    const existing = findEntryByLexicalKey(key);
    const variants = String(row.variantes || "").split(/[;,|]/).map((v) => v.trim()).filter(Boolean);
    const source = row.source || "Validation du référent linguistique";
    const category = /compos/i.test(row.categorie || "") ? "numeration_cardinale_composee" : "numeration_cardinale";
    const validationStatus = "valide_par_referent_linguistique";
    if (existing) {
      const merged = [
        ...String(existing.variantes || "").split(/[;,|]/),
        ...variants,
      ].map((v) => String(v || "").trim()).filter(Boolean);
      const unique = [...new Map(merged.map((v) => [normalizeLexicalKey(v), v])).values()];
      Object.assign(existing, {
        francais,
        categorie: category,
        source,
        statut: validationStatus,
        isCandidate: false,
        variantes: unique.join("; "),
        exemple_original: [existing.exemple_original, row.notes].filter(Boolean).join(" · "),
      });
    } else {
      pushEntry({
        id: row.id || uid(),
        soninke,
        francais,
        categorie: category,
        source,
        statut: validationStatus,
        variantes: variants.join("; "),
        exemple_original: row.notes || "",
        isCandidate: false,
      }, { checkVariants: false });
    }
  }

  state.entries = entries;
  console.info("[SoninkeGPT startup] lexical entries parsed", entries.length, Math.round(Date.now() - startupStartedAt), "ms");

  // 6. Phrases parallèles soninké–français (soninke-samples.jsonl)
  await yieldToUi();
  if (samplesJsonl) {
    const parsedSamples = [];
    for (const line of samplesJsonl.split(/\r?\n/)) {
      if (!line.trim()) continue;
      try {
        const obj = JSON.parse(line);
        if (obj.soninke && obj.french) parsedSamples.push(obj);
      } catch {}
    }
    state.samples = parsedSamples;
  }
  state.grammarRules = Array.isArray(grammarPayload?.rules) ? grammarPayload.rules.filter((rule) =>
    rule && typeof rule.id === "string" && typeof rule.title === "string" &&
    Array.isArray(rule.terms) && Array.isArray(rule.facts) && rule.facts.every((fact) => typeof fact === "string")
  ) : [];
  console.info("[SoninkeGPT startup] grammar rules indexed", state.grammarRules.length);
  await buildAttestationIndexesChunked();
  console.info("[SoninkeGPT startup] samples indexed", state.samples.length, Math.round(Date.now() - startupStartedAt), "ms");

  // 11. Contrôle linguistique : formes écartées (jamais présentées comme soninké)
  loadGuard();
  try {
    const payload = guardPayload;
    if (payload) {
      applyGuard(payload);
      try { localStorage.setItem("soninkegpt_guard_cache", JSON.stringify(payload)); } catch {}
    }
  } catch {}

  // Métadonnées audio en arrière-plan différé : le démarrage est terminé
  // pour l'interface ; l'index audio se complète sans bloquer le chat.
  if (typeof setTimeout === "function") {
    setTimeout(() => {
      ensureAudioMetadataLoaded().catch((error) => console.warn("[SoninkeGPT] deferred audio metadata failed", error));
    }, 0);
  } else {
    ensureAudioMetadataLoaded().catch(() => {});
  }
  updateCorpusStatus();
  console.info("[SoninkeGPT startup] ready", state.entries.length, state.audioByWord.size, Math.round(Date.now() - startupStartedAt), "ms");
}

function updateCorpusStatus() {
  const count = state.entries.length;
  const audioCount = state.audioByWord.size;
  const lexEl = $("#lexicon-count");
  const aboutEl = $("#about-count");
  const aboutAudioEl = $("#about-audio-count");
  const statusEl = $("#corpus-status");
  if (lexEl) lexEl.textContent = count || "—";
  if (aboutEl) aboutEl.textContent = count || "—";
  if (aboutAudioEl) aboutAudioEl.textContent = audioCount || "—";
  if (statusEl) {
    let status = `${count} entrées`;
    if (audioCount) status += ` · ${audioCount} audios de référence`;
    statusEl.textContent = status;
  }
  const refInfo = $("#reference-voice-info");
  if (refInfo) {
    const model = state.referenceVoice && state.referenceVoice.model ? state.referenceVoice.model : "corpus du référent";
    refInfo.textContent = `Voix de référence : ${model}, ${state.referenceVoice.references?.length || 0} enregistrements sources, ${audioCount} formes indexées. Aucune voix de synthèse du navigateur n'est utilisée.`;
  }
  const audioFilterBtn = document.querySelector('.dict-filter[data-dir="audio"]');
  if (audioFilterBtn && audioCount) {
    audioFilterBtn.textContent = `Audios (${audioCount})`;
  }
  updateFavoritesCount();
}

// ── Event Listeners ──
function initEvents() {
  const input = $("#message-input");
  const form = $("#chat-form");

  // Déverrouiller l'audio mobile dès le tout premier geste tactile / clic / clavier
  document.addEventListener("pointerdown", ensureAudioUnlocked, { once: true, passive: true });
  document.addEventListener("keydown", ensureAudioUnlocked, { once: true, passive: true });

  // Suivi de Shift pour distinguer Entrée (envoyer) de Shift+Entrée (retour à la ligne)
  document.addEventListener("keydown", (e) => { if (e.key === "Shift") state.shiftHeld = true; });
  document.addEventListener("keyup", (e) => { if (e.key === "Shift") state.shiftHeld = false; });

  // 1. Soumission du formulaire (<form id="chat-form">)
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      submitMessage(input.value);
    });
  }

  // 2. Clavier sur #message-input : Entrée fonctionne À TOUT MOMENT (desktop + iOS + Android)
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitMessage(input.value);
    }
  });

  // 3. Support claviers virtuels mobiles (iOS Safari / WKWebView beforeinput insertLineBreak / insertParagraph)
  input.addEventListener("beforeinput", (e) => {
    if (!state.shiftHeld && (e.inputType === "insertLineBreak" || e.inputType === "insertParagraph")) {
      e.preventDefault();
      submitMessage(input.value);
    }
  });

  // 4. Garde-fou mobile universel sur input (si un clavier mobile insère '\n' directement)
  input.addEventListener("input", () => {
    if (!state.shiftHeld && input.value.endsWith("\n")) {
      const cleaned = input.value.replace(/\r?\n+$/, "");
      input.value = cleaned;
      if (cleaned.trim()) {
        submitMessage(cleaned);
        return;
      }
    }
    autoResize(input);
    updateSendButton();
  });

  // 5. Touche Entrée globale (même si le focus est ailleurs sur la page, ou pour valider la dictée vocale)
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      if (state.listening) {
        e.preventDefault();
        finishVoiceSession();
        return;
      }
      const target = e.target;
      const tag = target && target.tagName ? target.tagName.toLowerCase() : "";
      const isTextField = tag === "textarea" || (tag === "input" && target.type !== "checkbox" && target.type !== "radio");
      const isActivatable = tag === "button" || tag === "a";
      if (!isTextField && !isActivatable && !target.closest(".modal-overlay") && !target.closest(".context-menu")) {
        if (input.value.trim()) {
          e.preventDefault();
          submitMessage(input.value);
        }
      }
    }
  });

  // 6. Clic direct sur le bouton Envoyer (au cas où un environnement ne déclenche pas form.submit)
  $("#send-btn").addEventListener("click", (e) => {
    e.preventDefault();
    submitMessage(input.value);
  });

  // 7. Assistant Vocal Soninké (micro bas de page + onglet Assistant vocal)
  const triggerVoiceAssistant = () => {
    closeAllModals();
    closeSidebar();
    if (state.listening) finishVoiceSession();
    else startListening();
  };

  $("#mic-btn").addEventListener("click", triggerVoiceAssistant);
  const welcomeMic = $("#welcome-mic-btn");
  if (welcomeMic) welcomeMic.addEventListener("click", triggerVoiceAssistant);

  const sidebarVoice = $("#sidebar-voice-btn");
  if (sidebarVoice) sidebarVoice.addEventListener("click", openVoicePanel);
  const voiceModalClose = $("#voice-modal-close");
  if (voiceModalClose) voiceModalClose.addEventListener("click", closeAllModals);

  const contributionsButton = $("#contributions-btn");
  if (contributionsButton) contributionsButton.addEventListener("click", openCommunityContributionPanel);
  syncCommunityContributionLanguage();
  window.SoninkeI18n?.subscribe?.(syncCommunityContributionLanguage);
  const contributionClose = $("#community-contribution-close");
  if (contributionClose) contributionClose.addEventListener("click", closeAllModals);
  const contributionTypeField = $("#community-contribution-type");
  if (contributionTypeField) contributionTypeField.addEventListener("change", syncCommunityContributionFields);
  syncCommunityContributionFields();
  const contributionForm = $("#community-contribution-form");
  if (contributionForm) {
    contributionForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const getValue = (id) => String($(id)?.value || "").trim();
      const selectedType = getValue("#community-contribution-type");
      const lexical = ["Mot", "Expression", "Phrase", "Proverbe", "Devinette", "Correction"].includes(selectedType);
      const formValue = getValue("#community-contribution-form-value");
      const subject = getValue("#community-contribution-subject");
      const details = getValue("#community-contribution-content");
      if (lexical && !formValue) {
        $("#community-contribution-form-value")?.focus();
        return;
      }
      if (!lexical && (!subject || !details)) {
        (!subject ? $("#community-contribution-subject") : $("#community-contribution-content"))?.focus();
        return;
      }
      const language = window.SoninkeI18n?.getLanguage?.() === "en" ? "en" : "fr";
      const typeMap = {
        Mot: "word", Expression: "expression", Phrase: "sentence", Proverbe: "proverb",
        Devinette: "riddle", Correction: "correction", Artiste: "artist",
        Histoire: "history", Culture: "culture", Lieu: "place", Archive: "archive", Autre: "other",
      };
      const contribution = {
        contribution_type: typeMap[selectedType] || "word",
        soninke_form: formValue || null,
        meaning: getValue("#community-contribution-meaning"),
        example: getValue("#community-contribution-example"),
        region: getValue("#community-contribution-region"),
        notes: getValue("#community-contribution-notes"),
        subject,
        content: details,
        source_details: getValue("#community-contribution-source"),
        related_dossier: getValue("#community-contribution-related-dossier"),
        submitted_language: language,
        website: getValue("#community-contribution-website"),
      };
      const status = $("#community-contribution-status");
      const submitButton = contributionForm.querySelector('button[type="submit"]');
      if (submitButton) submitButton.disabled = true;
      if (status) status.textContent = language === "en" ? "Sending your contribution securely…" : "Envoi sécurisé de votre contribution…";
      try {
        const apiBase = String(window.SONINKEGPT_API_BASE || "").replace(/\/+$/, "");
        if (!apiBase) throw new Error("API unavailable");
        const response = await fetch(apiBase + "/api/contributions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(contribution),
        });
        if (!response.ok) throw new Error("Submission failed");
        const result = await response.json();
        if (!result.accepted) throw new Error("Submission not accepted");
        if (status) {
          status.textContent = result.status === "duplicate"
            ? (language === "en"
              ? "Received and flagged as a possible duplicate. A reviewer must check it. It has not been added to the official corpus."
              : "Contribution reçue et signalée comme doublon possible. Un référent doit la vérifier. Elle n'est pas ajoutée au corpus officiel.")
            : (language === "en"
              ? "Contribution received and queued for human review. It is not validated and has not been added to the official corpus or audio."
              : "Contribution reçue et mise en attente de vérification humaine. Elle n'est pas validée et n'est ajoutée ni au corpus officiel ni aux audios.");
        }
        contributionForm.reset();
        syncCommunityContributionFields();
      } catch (error) {
        const fields = language === "en" ? [
          ["Type", selectedType], ["Subject", subject], ["Information / testimony", details],
          ["Suggested Soninke form", formValue], ["Meaning / translation", getValue("#community-contribution-meaning")],
          ["Example / context", getValue("#community-contribution-example")], ["Source", getValue("#community-contribution-source")],
          ["Region", getValue("#community-contribution-region")], ["Additional notes", getValue("#community-contribution-notes")],
        ] : [
          ["Type", selectedType], ["Sujet", subject], ["Information / témoignage", details],
          ["Forme soninkée proposée", formValue], ["Sens / traduction", getValue("#community-contribution-meaning")],
          ["Exemple / contexte", getValue("#community-contribution-example")], ["Source", getValue("#community-contribution-source")],
          ["Région", getValue("#community-contribution-region")], ["Précisions", getValue("#community-contribution-notes")],
        ];
        const draft = (language === "en" ? "SONINKEGPT COMMUNITY CONTRIBUTION\n" : "CONTRIBUTION COMMUNAUTAIRE SONINKEGPT\n") +
          fields.filter(([, value]) => value).map(([label, value]) => label + " : " + value).join("\n") +
          (language === "en"
            ? "\n\nStatus: local draft only; not submitted, not validated, and not added to the corpus."
            : "\n\nStatut : brouillon local uniquement ; non transmis, non validé et non intégré au corpus.");
        const copied = await copyToClipboard(draft);
        if (status) status.textContent = copied
          ? (language === "en"
            ? "The server could not be reached. Your contribution was copied as a local draft only; it was not submitted."
            : "Le serveur est inaccessible. Votre contribution a seulement été copiée comme brouillon local ; elle n'a pas été transmise.")
          : (language === "en"
            ? "The server could not be reached and copying failed. Nothing was submitted; your form remains available."
            : "Le serveur est inaccessible et la copie a échoué. Rien n'a été transmis ; votre formulaire est conservé.");
      } finally {
        if (submitButton) submitButton.disabled = false;
      }
    });
  }

  const quickTranslateForm = $("#quick-translate-form");
  if (quickTranslateForm) {
    quickTranslateForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const field = $("#quick-translate-input");
      const query = field ? field.value.trim() : "";
      if (!query) {
        if (field) field.focus();
        return;
      }
      field.value = "";
      closeAllModals();
      submitMessage(`Traduis « ${query} » en soninké`);
    });
  }

  const voiceFinishBtn = $("#voice-finish-btn");
  if (voiceFinishBtn) voiceFinishBtn.addEventListener("click", finishVoiceSession);
  const voiceCancelBtn = $("#voice-cancel-btn");
  if (voiceCancelBtn) voiceCancelBtn.addEventListener("click", cancelListening);

  // Lecteurs d'aperçu de la voix de référence (Lexique Audio + Paramètres)
  const welcomeGreetBtn = $("#welcome-greet-audio-btn");
  if (welcomeGreetBtn) {
    welcomeGreetBtn.addEventListener("click", () => playReferenceSample());
  }
  const settingsTestVoiceBtn = $("#settings-test-voice-btn");
  if (settingsTestVoiceBtn) {
    settingsTestVoiceBtn.addEventListener("click", () => playReferenceSample());
  }

  // 8. Boutons d'activation de la réponse audio vocale automatique
  $("#voice-reply-btn").addEventListener("click", () => setVoiceReplies(!state.voiceReplies));
  const topbarVoiceBtn = $("#topbar-voice-btn");
  if (topbarVoiceBtn) topbarVoiceBtn.addEventListener("click", () => setVoiceReplies(!state.voiceReplies));
  const voiceSwitch = $("#voice-replies-switch");
  if (voiceSwitch) voiceSwitch.addEventListener("click", () => setVoiceReplies(!state.voiceReplies));

  // New chat buttons
  $("#new-chat-btn").addEventListener("click", () => {
    closeAllModals();
    startNewChat();
  });
  $("#new-chat-btn-top").addEventListener("click", () => {
    closeAllModals();
    startNewChat();
  });
  $$(".brand, .topbar-brand").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      closeAllModals();
      startNewChat();
    });
  });

  // Menu mobile & bascule barre latérale bureau
  $("#menu-btn").addEventListener("click", openSidebar);
  const sidebarToggleBtn = $("#sidebar-toggle-btn");
  if (sidebarToggleBtn) {
    sidebarToggleBtn.addEventListener("click", () => {
      const sb = $("#sidebar");
      if (sb) sb.classList.toggle("collapsed");
    });
  }
  $("#sidebar-close").addEventListener("click", closeSidebar);
  $("#sidebar-overlay").addEventListener("click", closeSidebar);

  // Thème
  $("#theme-toggle").addEventListener("click", toggleTheme);
  $$(".theme-option[data-theme]").forEach((btn) => {
    btn.addEventListener("click", () => applyTheme(btn.dataset.theme));
  });

  // Niveau d'apprentissage (Paramètres)
  $$(".level-option").forEach((btn) => {
    btn.addEventListener("click", () => setLevel(btn.dataset.level));
  });

  // Paramètres
  $("#settings-btn").addEventListener("click", openSettingsPanel);
  $("#settings-close").addEventListener("click", closeAllModals);

  // Lexique Audio
  $("#dictionary-btn").addEventListener("click", () => openDictionaryPanel());
  $("#dictionary-close").addEventListener("click", closeAllModals);
  $("#dict-search").addEventListener("input", renderDictResults);

  // Favoris (proverbes, histoires, phrases, traductions)
  $("#favorites-btn").addEventListener("click", openFavoritesPanel);
  $("#favorites-close").addEventListener("click", closeAllModals);

  const favAddForm = $("#favorite-add-form");
  if (favAddForm) {
    favAddForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const snkInput = $("#fav-input-snk");
      const frInput = $("#fav-input-fr");
      const typeSelect = $("#fav-input-type");
      const snkVal = snkInput ? snkInput.value.trim() : "";
      const frVal = frInput ? frInput.value.trim() : "";
      const typeVal = typeSelect ? typeSelect.value : "traduction";
      if (!snkVal) {
        if (snkInput) snkInput.focus();
        return;
      }
      if (!isFavorite(snkVal, frVal)) {
        state.favorites.unshift({
          snk: snkVal,
          fr: frVal,
          type: typeVal,
          source: "Favoris personnels",
          createdAt: Date.now(),
        });
        saveFavorites();
      }
      if (snkInput) snkInput.value = "";
      if (frInput) frInput.value = "";
      if (!matchesFavoriteFilter({ type: typeVal }, state.favoriteFilter)) {
        state.favoriteFilter = "all";
        $$(".dict-filter[data-fav-filter]").forEach((b) => b.classList.toggle("active", b.dataset.favFilter === "all"));
      }
      syncFavoriteButtons();
      renderFavorites();
      updateFavoritesCount();
    });
  }

  $$(".dict-filter[data-fav-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.favoriteFilter = btn.dataset.favFilter;
      $$(".dict-filter[data-fav-filter]").forEach((b) => b.classList.toggle("active", b === btn));
      renderFavorites();
    });
  });

  $$(".dict-filter[data-dir]").forEach((btn) => {
    btn.addEventListener("click", () => {
      dictDirection = btn.dataset.dir;
      $$(".dict-filter[data-dir]").forEach((b) => b.classList.toggle("active", b === btn));
      renderDictResults();
    });
  });

  // Recherche dans l'historique
  $("#search-conversations").addEventListener("input", renderConversationList);

  // Menu contextuel & suppression
  $$("#context-menu .context-item").forEach((item) => {
    item.addEventListener("click", () => handleContextAction(item.dataset.action));
  });
  $("#delete-cancel").addEventListener("click", () => {
    deleteTargetId = null;
    $("#delete-modal").classList.remove("visible");
  });
  $("#delete-confirm").addEventListener("click", confirmDelete);

  $("#clear-all-data").addEventListener("click", () => {
    if (confirm(window.SoninkeI18n ? window.SoninkeI18n.tr("Supprimer toutes les discussions ? Les favoris sont conservés.") : "Supprimer toutes les discussions ? Les favoris sont conservés.")) {
      state.conversations = [];
      state.activeConversationId = null;
      saveConversations();
      renderConversationList();
      renderMessages();
      updateTopbarTitle();
      $("#settings-modal").classList.remove("visible");
    }
  });

  // Délégation globale : Copier, Écouter toute la réponse, Écouter Soninké seul, Lecture audio mot/phrase
  document.addEventListener("click", async (e) => {
    const copyBtn = e.target.closest(".msg-action-btn[data-copy]");
    if (copyBtn) {
      const success = await copyToClipboard(copyBtn.dataset.copy);
      if (success) {
        copyBtn.classList.add("copied");
        const label = copyBtn.querySelector("span");
        const orig = label ? label.textContent : copyBtn.textContent;
        if (label) label.textContent = "Copié";
        else copyBtn.textContent = "Copié";
        setTimeout(() => {
          copyBtn.classList.remove("copied");
          if (label) label.textContent = orig;
          else copyBtn.textContent = orig;
        }, 1800);
      }
      return;
    }

    const explainBtn = e.target.closest("[data-explain-index]");
    if (explainBtn) {
      const conv = getConversation(state.activeConversationId);
      const msg = conv?.messages[Number(explainBtn.dataset.explainIndex)];
      if (msg) {
        const body = explainBtn.closest(".message-body");
        let panel = body.querySelector(".french-explanation");
        if (!panel) { panel = document.createElement("pre"); panel.className = "french-explanation"; body.append(panel); }
        panel.textContent = explainFrench(msg.content);
      }
      return;
    }
    const speakBtn = e.target.closest(".msg-action-btn[data-speak-index]");
    if (speakBtn) {
      if (speakBtn.classList.contains("speaking")) {
        stopSpeech();
        return;
      }
      const conv = getConversation(state.activeConversationId);
      const idx = parseInt(speakBtn.dataset.speakIndex, 10);
      if (conv && conv.messages[idx] && conv.messages[idx].role === "assistant") {
        $$(".msg-action-btn.speaking").forEach((b) => b.classList.remove("speaking"));
        speakBtn.classList.add("speaking");
        speakResponse(conv.messages[idx].content, { soninkeOnly: false });
      }
      return;
    }

    const speakSnkBtn = e.target.closest(".msg-action-btn[data-speak-soninke-index]");
    if (speakSnkBtn) {
      if (speakSnkBtn.classList.contains("speaking")) {
        stopSpeech();
        return;
      }
      const conv = getConversation(state.activeConversationId);
      const idx = parseInt(speakSnkBtn.dataset.speakSoninkeIndex, 10);
      if (conv && conv.messages[idx] && conv.messages[idx].role === "assistant") {
        $$(".msg-action-btn.speaking").forEach((b) => b.classList.remove("speaking"));
        speakSnkBtn.classList.add("speaking");
        speakResponse(conv.messages[idx].content, { soninkeOnly: true });
      }
      return;
    }

    const favToggle = e.target.closest(".fav-toggle[data-fav-snk]");
    if (favToggle) {
      toggleFavorite({
        snk: favToggle.dataset.favSnk,
        fr: favToggle.dataset.favFr,
        type: favToggle.dataset.favType,
      });
      return;
    }

    const favMsgBtn = e.target.closest("[data-fav-msg-index]");
    if (favMsgBtn) {
      const conv = getConversation(state.activeConversationId);
      const msgIdx = Number(favMsgBtn.dataset.favMsgIndex);
      const msg = conv && conv.messages[msgIdx];
      const prevUserMsg = conv && msgIdx > 0 ? conv.messages[msgIdx - 1] : null;
      const contextText = `${prevUserMsg?.content || ""} ${msg?.content || ""}`;
      const inferredCategory = /proverbe/i.test(contextText)
        ? "proverbe"
        : /histoire|récit|conte/i.test(contextText)
          ? "histoire"
          : null;
      if (msg) {
        const items = pairItemsOf(msg.content);
        const allSaved = items.length > 0 && items.every((item) => isFavorite(item.snk, item.fr));
        for (const item of items) {
          if (allSaved) {
            const key = favoriteKey(item.snk, item.fr);
            state.favorites = state.favorites.filter((f) => favoriteKey(f.snk, f.fr) !== key);
          } else if (!isFavorite(item.snk, item.fr)) {
            state.favorites.unshift({
              ...item,
              type: inferredCategory || item.type,
              source: "Réponse",
              createdAt: Date.now(),
            });
          }
        }
        saveFavorites();
        updateFavoritesCount();
        syncFavoriteButtons();
        renderFavorites();
      }
      return;
    }

    const favRemove = e.target.closest("[data-fav-remove]");
    if (favRemove) {
      const [snk, fr] = favRemove.dataset.favRemove.split("|");
      toggleFavorite({ snk, fr });
      return;
    }

    const audioBtn = e.target.closest(".audio-play-btn[data-audio-word]");
    if (audioBtn) {
      playWordAudio(audioBtn.dataset.audioWord, audioBtn);
    }
  });

  // Cartes de suggestions rapides (dans les panneaux du menu)
  $$(".suggestion-card").forEach((card) => {
    card.addEventListener("click", () => {
      const promptText = card.dataset.prompt;
      if (promptText) {
        closeAllModals();
        closeSidebar();
        submitMessage(promptText);
      }
    });
  });

  // Fermeture des modales
  $$(".modal-overlay").forEach((overlay) => {
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeAllModals();
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      const academyWasOpen = $("#academy-modal")?.classList.contains("visible");
      closeAllModals();
      if (academyWasOpen) $("#academy-btn")?.focus();
      $("#context-menu").classList.remove("visible");
      closeSidebar();
      if (state.listening) cancelListening();
    }
  });

  if (window.matchMedia) {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      if (localStorage.getItem(THEME_KEY) === "auto") applyTheme("auto");
    });
  }


}

// ── Initialisation ──
async function init() {
  // Installer les interactions avant toute lecture de préférences ou de données.
  // Une erreur de stockage / d'initialisation ne doit jamais laisser l'interface
  // entièrement inerte (notamment sur Safari iOS).
  initEvents();

  initTheme();
  loadConversations();
  loadFavorites();
  loadGuard();

  try {
    const savedLevel = localStorage.getItem(LEVEL_KEY);
    state.level = LEVELS[savedLevel] ? savedLevel : "debutant";
  } catch { state.level = "debutant"; }
  setLevel(state.level, false);

  try { state.voiceReplies = localStorage.getItem(VOICE_PREF_KEY) !== "0"; } catch {}
  syncVoiceReplyUI();

  updateSendButton();
  renderConversationList();
  renderMessages();
  renderFavorites();
  updateFavoritesCount();

  state.dataReady = loadAllData();
  await state.dataReady;

  // Le corpus est chargé : rafraîchir les statuts de validation affichés
  renderFavorites();
  renderMessages();
}

init();
