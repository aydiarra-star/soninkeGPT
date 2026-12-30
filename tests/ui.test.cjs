const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
const css = fs.readFileSync('styles.css', 'utf8');
const js = fs.readFileSync('app.js', 'utf8');
const academyJs = fs.readFileSync('academy.js', 'utf8');
const academyPracticeJs = fs.readFileSync('academy-practice.js', 'utf8');
const featureLoaderJs = fs.readFileSync('feature-loader.js', 'utf8');

function extractElementById(markup, id) {
  const startRe = new RegExp(`<([a-z0-9-]+)\\b[^>]*\\bid="${id}"[^>]*>`, 'i');
  const m = markup.match(startRe);
  if (!m) return null;
  const tag = m[1];
  let idx = m.index + m[0].length;
  let depth = 1;
  const tokenRe = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
  tokenRe.lastIndex = idx;
  while (depth > 0) {
    const next = tokenRe.exec(markup);
    assert(next, `Unclosed <${tag}> for id="${id}"`);
    depth += next[1] === '/' ? -1 : 1;
    idx = tokenRe.lastIndex;
  }
  return markup.slice(m.index, idx);
}

// English offline fallback may use only explicit English gloss fields on confirmed entries.
const englishFallbackStart = js.indexOf('function buildEnglishLocalFallback');
const englishFallbackEnd = js.indexOf('async function generateConversationResponse', englishFallbackStart);
assert(englishFallbackStart >= 0 && englishFallbackEnd > englishFallbackStart,
  'Le repli anglais local doit être défini avant le moteur conversationnel');
const englishFallbackSource = js.slice(englishFallbackStart, englishFallbackEnd);
assert.match(englishFallbackSource, /entry\.english/,
  'Le repli doit lire un champ anglais explicite');
assert.match(englishFallbackSource, /valide_par_referent|validated|approved|confirmed/,
  'Le repli doit exiger un statut confirmé');
assert(!englishFallbackSource.includes('entry.exemple_original') && !englishFallbackSource.includes('entry.source'),
  'Les exemples et extraits de source ne doivent jamais devenir des traductions anglaises');
assert.match(js, /buildEnglishLocalFallback\(message\)/,
  'Le mode anglais doit tenter le dictionnaire local après échec du service distant');
assert(js.includes("I won't guess a translation"),
  'En absence de donnée anglaise confirmée, le mode anglais doit expliquer qu’aucune traduction ne sera inventée');

// Response language remains additive and separate from the validated corpus.
const responseLanguage = extractElementById(html, 'response-language');
assert(responseLanguage && responseLanguage.includes('value="fr"') && responseLanguage.includes('value="en"'),
  'Le sélecteur doit proposer le français et l’anglais');
assert(js.includes('soninkegpt_response_language'), 'La préférence linguistique doit être persistée');
assert(js.includes('response_language: responseLanguage'), 'La langue doit être transmise à l’API');
assert(js.includes('if (responseLanguage === "en")'), 'Le mode anglais doit traiter aussi les requêtes courtes');
assert(html.includes('src="ui-language.js'), 'Le module de langue de l’interface doit être chargé');

// 1. Page d'accueil épurée (#welcome-screen)
const welcomeScreen = extractElementById(html, 'welcome-screen');
assert(welcomeScreen, '#welcome-screen must exist');
assert(welcomeScreen.includes('Bienvenue sur SoninkeGPT'), 'Le titre Bienvenue sur SoninkeGPT doit être présent');
assert(welcomeScreen.includes("L’assistant vocal pour découvrir et pratiquer le soninké"), 'La sous-description doit être présente');

for (const forbiddenInHome of [
  'Parlez en soninké',
  'Traduisez instantanément',
  'Apprenez la langue',
  'Écoutez la prononciation authentique',
  'Commencer à parler',
  'Écouter la voix de référence',
  "Niveau d'apprentissage",
  'Suggestions rapides',
  'Présente-toi',
  'Traduis cette phrase',
  'Apprends-moi 5 mots',
  'welcome-features',
  'welcome-actions',
  'level-section',
  'suggestion-card',
]) {
  assert(
    !welcomeScreen.includes(forbiddenInHome),
    `L'écran central #welcome-screen ne doit plus contenir : ${forbiddenInHome}`
  );
}

// Barre de saisie en bas conservée dans #main-area
const inputArea = extractElementById(html, 'input-area');
assert(inputArea, '#input-area doit être présent');
assert(inputArea.includes('id="message-input"'), 'Zone de texte requise');
assert(inputArea.includes('id="mic-btn"'), 'Bouton micro requis');
assert(inputArea.includes('id="send-btn"'), 'Bouton envoi requis');
assert(inputArea.includes('id="voice-reply-btn"'), 'Bouton voix requis');

// 2. Menu latéral & 4 onglets structurés
const sidebar = extractElementById(html, 'sidebar');
assert(sidebar, '#sidebar doit être présent');
for (const tabLabel of ['Assistant vocal', 'Lexique Audio', 'Favoris', 'Paramètres']) {
  assert(sidebar.includes(tabLabel), `L'onglet « ${tabLabel} » doit figurer dans la barre latérale`);
}

// Contenu déplacé dans chacun des 4 onglets
const voiceModal = extractElementById(html, 'voice-modal');
assert(voiceModal && voiceModal.includes('Commencer à parler'), 'Assistant vocal doit contenir « Commencer à parler »');
assert(voiceModal.includes('Parlez en soninké') && voiceModal.includes('Traduisez instantanément'), 'Assistant vocal doit regrouper parole et traduction');
assert(voiceModal.includes('Traduis cette phrase') && voiceModal.includes('Présente-toi en soninké'), 'Assistant vocal doit proposer les actions rapides vocales/traduction');

const dictModal = extractElementById(html, 'dictionary-modal');
assert(dictModal && dictModal.includes('Écouter la voix de référence'), 'Lexique Audio doit contenir « Écouter la voix de référence »');
assert(dictModal.includes('data-dir="recent"') && dictModal.includes('Nouveautés'),
  'Le dictionnaire doit ouvrir un onglet Nouveautés pour les dernières entrées');
assert(dictModal.includes('data-dir="review"') && dictModal.includes('Comparer les sens'),
  'Le dictionnaire doit proposer un onglet séparé pour les 293 collisions à arbitrer');
const dictionaryRenderer = js.slice(js.indexOf('function renderDictResults'), js.indexOf('// ── Sidebar Toggle'));
assert(academyJs.includes("Lire les mots confirmés et reconnaître leurs variantes documentées"),
  "Les objectifs de lecture doivent rester liés aux formes confirmées et aux variantes documentées.");
assert(academyJs.includes("Découvrir les expressions dont le sens est confirmé"),
  "L’Académie ne doit enseigner comme acquis que les expressions au sens confirmé.");
assert(academyPracticeJs.includes("Chaque forme non ambiguë retenue pour cette leçon donne lieu à deux exercices"),
  "Les exercices doivent préciser qu’ils portent sur des formes non ambiguës.");
assert(js.includes("pendingExactSamples"),
  "Une correspondance d’exemple candidate ne doit pas être présentée comme une traduction exacte confirmée.");
const teachingRetrieval = js.slice(js.indexOf("function buildTeachingCorpusQuery"), js.indexOf("async function generateConversationResponse"));
assert(teachingRetrieval.includes("valide_par_referent_linguistique") &&
  teachingRetrieval.includes("historyText") &&
  teachingRetrieval.includes("!hasAlreadyAppeared(form)") &&
  teachingRetrieval.includes("!hasAlreadyAppeared(french)"),
  "Une nouvelle leçon doit être choisie dans le lexique confirmé en excluant les formes et sens déjà enseignés.");
assert(js.includes("buildTeachingCorpusQuery(conversation, message)"),
  "Les demandes d'enseignement doivent utiliser l'historique pour sélectionner un nouveau contenu.");
assert(!js.includes('const retrievalQuery = teachingRequest ? "Nawari" : message;'),
  "Le moteur ne doit plus forcer Nawari comme contenu de toutes les leçons.");
assert(js.includes("Prononciation validée · sens à confirmer"),
  "La validation de la prononciation ne doit pas être confondue avec la validation du sens.");
assert(dictionaryRenderer.includes('state.documentCollisionRecords') && dictionaryRenderer.includes('Glose actuelle du lexique'),
  'Le rendu À arbitrer doit afficher les deux gloses sans fusion automatique');
assert(dictionaryRenderer.includes('state.referenceCorpusRecords'),
  'Le dictionnaire doit afficher aussi les proverbes, expressions et entrées du corpus de référence');
assert(dictionaryRenderer.includes('dictDirection === "recent"'),
  'Le filtre Nouveautés doit isoler les lots récemment intégrés');
assert(dictionaryRenderer.includes('Traduction non fournie'),
  'Les expressions sans glose doivent rester visibles sans traduction inventée');
assert(dictModal.includes('Apprenez la langue') && dictModal.includes('Écoutez la prononciation authentique'), 'Lexique Audio doit regrouper apprentissage et écoute authentique');
assert(dictModal.includes('Apprends-moi 5 mots'), 'Lexique Audio doit inclure les modules de vocabulaire');

const favModal = extractElementById(html, 'favorites-modal');
assert(favModal, '#favorites-modal doit exister');
for (const cat of ['Traductions', 'Phrases', 'Proverbes', 'Histoires']) {
  assert(favModal.includes(cat), `Favoris doit proposer le classement : ${cat}`);
}
assert(favModal.includes('Donne-moi un proverbe') && favModal.includes('Raconte une histoire'), 'Favoris doit permettre de retrouver proverbes et histoires');

const settingsModal = extractElementById(html, 'settings-modal');
assert(settingsModal && settingsModal.includes("Niveau d'apprentissage"), 'Paramètres doit contenir « Niveau d\'apprentissage »');
for (const lvl of ['Débutant', 'Intermédiaire', 'Avancé']) {
  assert(settingsModal.includes(lvl), `Paramètres doit contenir le niveau : ${lvl}`);
}
assert(settingsModal.includes('id="voice-replies-switch"'), 'Paramètres doit contenir les réglages audio');

// 3. Charte graphique crème / marron / doré intacte
assert(css.includes('--primary: #B8860B'), 'Teinte dorée #B8860B conservée');
assert(css.includes('--bg: #FAF6E9'), 'Teinte crème #FAF6E9 conservée');
assert(css.includes('--primary-ink: #5E4517') && css.includes('--primary-deep: #3B2C12'), 'Teintes marron conservées');

// Les réponses pédagogiques disposent de cartes compactes et de styles mobiles dédiés.
assert(css.includes('.lesson-card') && css.includes('.lesson-card-title') && css.includes('.lesson-section-title'),
  'Les leçons du chat doivent être présentées en cartes pédagogiques');
assert(css.includes('.soninke-pair-unverified'),
  'Les formes sans attestation doivent disposer d’un état visuel explicite');

// 3b. Intégrité 100 % des IDs DOM référencés entre index.html et app.js
const htmlIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
const jsIds = [...new Set([...js.matchAll(/["']#([a-zA-Z0-9_-]+)["']/g)].map(m => m[1]))];
const missingIds = jsIds.filter(id => !htmlIds.has(id) && !['audio-notice', 'typing-indicator'].includes(id));
assert.deepEqual(missingIds, [], `Aucun ID manquant entre app.js et index.html (manquants : ${missingIds.join(', ')})`);

// 4. Exécution JS des filtres de favoris, niveaux et init() complet sur DOM simulé
function makeMockEl(id = '') {
  const classes = new Set();
  const attrs = new Map();
  return {
    id,
    value: '',
    textContent: '',
    innerHTML: '',
    hidden: false,
    disabled: false,
    style: {},
    dataset: { dir: 'all', favFilter: 'all', level: 'debutant', openPanel: 'voice-modal', theme: 'light', prompt: 'Bonjour' },
    classList: {
      add: (...c) => c.forEach(x => classes.add(x)),
      remove: (...c) => c.forEach(x => classes.delete(x)),
      toggle: (x, force) => {
        const next = force !== undefined ? !!force : !classes.has(x);
        if (next) classes.add(x); else classes.delete(x);
        return next;
      },
      contains: (x) => classes.has(x),
    },
    setAttribute: (k, v) => attrs.set(k, String(v)),
    getAttribute: (k) => attrs.get(k) ?? null,
    addEventListener: () => {},
    removeEventListener: () => {},
    querySelector: () => null,
    querySelectorAll: () => [],
    append: () => {},
    appendChild: () => {},
    remove: () => {},
    focus: () => {},
    select: () => {},
    closest: () => null,
  };
}
const elCache = new Map();
const getEl = (sel) => {
  if (!elCache.has(sel)) elCache.set(sel, makeMockEl(sel.replace(/^#/, '')));
  return elCache.get(sel);
};

const sandbox = {
  assert,
  console,
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval,
  requestAnimationFrame: (fn) => fn(),
  document: {
    documentElement: makeMockEl('html'),
    body: makeMockEl('body'),
    createElement: (tag) => makeMockEl(tag),
    querySelector: (sel) => getEl(sel),
    querySelectorAll: (sel) => [getEl(sel)],
    addEventListener: () => {},
    removeEventListener: () => {},
  },
  window: { matchMedia: () => ({ matches: false, addEventListener: () => {} }) },
  navigator: {},
  localStorage: { getItem: () => null, setItem: () => {} },
  fetch: async () => ({ ok: false, text: async () => '' }),
};
vm.createContext(sandbox);
vm.runInContext(js, sandbox);

// Temporal questions cover broad clock/calendar intents without hijacking lexical or weather queries.
assert.equal(vm.runInContext("isTemporalQuestion('Quel jour sommes-nous aujourd’hui ?')", sandbox), true);
assert.equal(vm.runInContext("isTemporalQuestion('Quelle heure est-il ?')", sandbox), true);
assert.equal(vm.runInContext("isTemporalQuestion('Quel mois sommes-nous ?')", sandbox), true);
assert.equal(vm.runInContext("isTemporalQuestion('En quelle année sommes-nous ?')", sandbox), true);
assert.equal(vm.runInContext("isTemporalQuestion('Quelle est la date aujourd’hui ?')", sandbox), true);
assert.equal(vm.runInContext("isTemporalQuestion('Quelle saison sommes-nous ?')", sandbox), true);
assert.equal(vm.runInContext("isTemporalQuestion('Quel est le jour de la semaine ?')", sandbox), true);
assert.equal(vm.runInContext("isTemporalQuestion('Quelle heure est-il maintenant ?')", sandbox), true);
assert.equal(vm.runInContext("isTemporalQuestion('Comment dire jour en soninké ?')", sandbox), false);
assert.equal(vm.runInContext("isTemporalQuestion('Travail demain')", sandbox), false);
assert.equal(vm.runInContext("isTemporalQuestion('Je viendrai demain')", sandbox), false);
assert.equal(vm.runInContext("isTemporalQuestion('Jour aujourd’hui')", sandbox), true);
assert.equal(vm.runInContext("isTemporalQuestion('demain')", sandbox), true);
assert.equal(vm.runInContext("isTemporalQuestion('What time is it now?')", sandbox), true);
assert.equal(vm.runInContext("isTemporalQuestion('What day is it today?')", sandbox), true);
assert.equal(vm.runInContext("isTemporalQuestion('What month is it?')", sandbox), true);
assert.equal(vm.runInContext("isTemporalQuestion('tomorrow')", sandbox), true);
assert.equal(vm.runInContext("isTemporalQuestion('Traduis « je mange le riz chaque jour » en soninké')", sandbox), false);
assert.equal(vm.runInContext("isTemporalQuestion('Il fait quel temps aujourd’hui ?')", sandbox), false);
const fixedTemporalFacts = vm.runInContext("getTemporalFacts(new Date('2026-12-27T15:30:00Z'))", sandbox);
assert.equal(fixedTemporalFacts.year, '2026');
assert.ok(fixedTemporalFacts.timezone, 'Le contexte temporel doit déclarer le fuseau local.');
assert.ok(fixedTemporalFacts.weekday_fr && fixedTemporalFacts.month_fr && fixedTemporalFacts.day);
assert.equal(fixedTemporalFacts.relative_dates.tomorrow, 'lundi 28 décembre 2026');
assert.equal(fixedTemporalFacts.relative_dates.yesterday, 'samedi 26 décembre 2026');
const localTemporalAnswer = vm.runInContext("temporalLocalFallback('Quel jour sommes-nous aujourd’hui ?')", sandbox);
assert.match(localTemporalAnswer, /Date locale/);
assert.match(localTemporalAnswer, /lenki/);
assert.match(localTemporalAnswer, /koota/);
assert.match(localTemporalAnswer, /règle grammaticale déjà validée/);
const localClockAnswer = vm.runInContext("temporalLocalFallback('Quelle heure est-il ?')", sandbox);
assert.match(localClockAnswer, /Heure locale/);
const tomorrowAnswer = vm.runInContext("temporalLocalFallback('Quelle date sera-t-on demain ?')", sandbox);
assert.match(tomorrowAnswer, /Date de demain/);
assert.doesNotMatch(tomorrowAnswer, /Date locale/);
assert.equal(vm.runInContext("isTemporalQuestion('Quel moment de la journée sommes-nous ?')", sandbox), true);
assert.doesNotMatch(localClockAnswer, /Mots soninkés attestés disponibles/);


vm.runInContext(`
  state.entries = [
    { soninke: 'xari', francais: 'pierre', english: 'good', statut: 'valide_par_referent_linguistique', exemple_original: 'God is good.' },
    { soninke: 'kandidat', francais: 'dieu', english: 'god', statut: 'candidat_a_verifier', exemple_original: 'God created everything.' }
  ];
`, sandbox);
assert.match(vm.runInContext("buildEnglishLocalFallback('Good')", sandbox), /xari/);
assert.equal(vm.runInContext("buildEnglishLocalFallback('God')", sandbox), '',
  'Une entrée anglaise candidate ne doit pas être présentée comme une traduction confirmée');

// Les équivalences explicitement validées doivent être chargées depuis le lexique actif.
const activeEnglishLexiconText = fs.readFileSync('data/source/lexique-soninke-fr-base.csv', 'utf8');
const activeEnglishRows = vm.runInContext(`parseCSV(${JSON.stringify(activeEnglishLexiconText)}, ';')`, sandbox);
vm.runInContext('state.entries = ' + JSON.stringify(activeEnglishRows) + ';', sandbox);
assert.match(vm.runInContext("buildEnglishLocalFallback('Good')", sandbox), /sire/);
assert.match(vm.runInContext("buildEnglishLocalFallback('God')", sandbox), /Alla/);
assert.doesNotMatch(vm.runInContext("buildEnglishLocalFallback('Good')", sandbox), /bo/);
assert.equal(activeEnglishRows.find(row => row.soninke === 'sire').english, 'good');
assert.equal(activeEnglishRows.find(row => row.soninke === 'Alla').english, 'God');
assert.equal(activeEnglishRows.find(row => row.soninke === 'sire').variantes, '',
  'La validation anglaise ne doit pas être enregistrée comme variante orthographique');

assert.equal(vm.runInContext("matchesFavoriteFilter({ type: 'mot' }, 'traduction')", sandbox), true);
assert.equal(vm.runInContext("matchesFavoriteFilter({ type: 'proverbe' }, 'proverbe')", sandbox), true);
assert.equal(vm.runInContext("matchesFavoriteFilter({ type: 'histoire' }, 'histoire')", sandbox), true);
assert.equal(vm.runInContext("matchesFavoriteFilter({ type: 'phrase' }, 'phrase')", sandbox), true);
assert.equal(vm.runInContext("favoriteTypeLabel('proverbe')", sandbox), 'Proverbe');
assert.equal(vm.runInContext("favoriteTypeLabel('histoire')", sandbox), 'Histoire');


/* 5. Rappel lexical bilingue : exact Soninké, variante orthographique,
   français exact, couverture multi-mots et conservation des statuts. */
vm.runInContext(`
  state.entries = [
    { id: 'retrieval-exact', soninke: 'xari', francais: 'pierre', variantes: 'khari', statut: 'validé', categorie: 'nom', source: 'fixture-test', definition: 'pierre noire' },
    { id: 'retrieval-candidate', soninke: 'xaraxu', francais: 'rocher', variantes: '', statut: 'candidat_a_verifier', categorie: 'nom', source: 'fixture-test', definition: '' },
    // Formes synthétiques de test : elles vérifient le traitement technique des tons,
    // sans prétendre fournir des traductions ou des entrées lexicales réelles.
    { id: 'tone-high', soninke: 'kári', francais: 'forme test haute', variantes: '', statut: 'fixture', categorie: 'test', source: 'fixture-test' },
    { id: 'tone-low', soninke: 'kàri', francais: 'forme test basse', variantes: '', statut: 'fixture', categorie: 'test', source: 'fixture-test' },
    { id: 'short-form', soninke: 'di', francais: 'forme test courte', variantes: '', statut: 'fixture', categorie: 'test', source: 'fixture-test' },
    { id: 'short-pronoun-a', soninke: 'A', francais: 'il / elle', variantes: '', statut: 'valide_par_referent_linguistique', categorie: 'pronom_personnel', source: 'fixture-test' },
    { id: 'short-pronoun-i', soninke: 'I', francais: 'vous', variantes: '', statut: 'valide_par_referent_linguistique', categorie: 'pronom_personnel', source: 'fixture-test' },
    { id: 'short-pronoun-o', soninke: 'O', francais: 'nous', variantes: '', statut: 'valide_par_referent_linguistique', categorie: 'pronom_personnel', source: 'fixture-test' },
    { id: 'known-soninke-verb', soninke: 'yige', francais: 'manger', variantes: '', statut: 'fixture', categorie: 'verbe', source: 'fixture-test' }
  ];
  state.samples = [];
  state.audioList = [];
  // Une mention « source externe à confirmer » reste une candidate,
  // même si la forme est présente dans le livret local.
  const sharedForm = attestationOf('qa moxo');
  assert.equal(sharedForm.level, 'corpus', 'Une relation à vérifier ne doit pas dégrader une autre relation de sens attestée');
  assert.equal(isAttestedSoninkeSpan('qa moxo'), true, 'Une forme confirmée dans une relation reste attestée malgré une autre relation à vérifier');
  const pendingRelation = lookupPhrasebook('comment allez-vous');
  assert.equal(pendingRelation.some(p => isPhrasebookPending(p)), true, 'La relation française externe doit garder son statut à vérifier');
  assert.match(formatPhrasebookBullet(pendingRelation[0]), /sens à confirmer/i, 'Le statut de la relation à vérifier doit être visible');
  const pendingGrammarReply = grammarAnswer('comment allez-vous');
  assert.match(pendingGrammarReply, /à vérifier avec le référent/i, 'La réponse grammaticale doit signaler une traduction en attente');
  assert(!pendingGrammarReply.includes('source externe à confirmer'), 'Les notes internes de provenance ne doivent pas être exposées dans la réponse');
  assert(explainFrench('{{pair:qa moxo|comment ça va|expression}}').includes('comment allez-vous (à vérifier avec le référent)'), 'L’explication du soninké doit distinguer la relation de traduction en attente');
  const pendingFallback = fallbackComposedPhrase('comment allez-vous');
  assert(pendingFallback && /sens à confirmer/i.test(pendingFallback), 'Le repli lexical doit conserver le statut de la correspondance');
  assert.equal(isPhrasebookPending(PHRASEBOOK.find(p => p.fr === 'comment allez-vous')), true, 'Le marqueur de provenance à confirmer doit être reconnu');
  PHRASEBOOK.splice(0, PHRASEBOOK.length);
`, sandbox);

const orthographicMatch = vm.runInContext("buildLocalCorpusContext('khari')", sandbox);
assert(orthographicMatch.context.includes('Soninké: xari'), 'Une variante orthographique documentée doit retrouver la forme originale');
assert(orthographicMatch.context.includes('Validation: validé'), 'Le statut de validation doit être conservé');
assert.equal(orthographicMatch.sources[0].id, 'retrieval-exact', 'La correspondance exacte doit remonter en premier');

const frenchExactMatch = vm.runInContext("buildLocalCorpusContext('pierre')", sandbox);
assert(frenchExactMatch.context.includes('Soninké: xari'), 'Une recherche française exacte doit retrouver son entrée soninkée');

const multiWordMatch = vm.runInContext("buildLocalCorpusContext('pierre noire')", sandbox);
assert(multiWordMatch.context.includes('Soninké: xari'), 'Une recherche française multi-mots doit exploiter la définition');

const candidateMatch = vm.runInContext("buildLocalCorpusContext('xaraxu')", sandbox);
assert(candidateMatch.context.includes('Validation: à vérifier'), 'Une entrée candidate doit garder son statut non validé');

const shortPrefix = vm.runInContext("buildLocalCorpusContext('xar')", sandbox);
assert(!shortPrefix.context.includes('Soninké: xari'), 'Un préfixe court ne doit pas créer un faux rapprochement lexical');

// Les marques tonales saisies explicitement doivent être respectées.
// Les fixtures kári/kàri sont synthétiques et ne sont pas des affirmations lexicales.
const explicitToneMatch = vm.runInContext("buildLocalCorpusContext('kàri')", sandbox);
assert(explicitToneMatch.context.includes('Soninké: kàri'), 'La forme portant le ton saisi doit être retrouvée');
assert(!explicitToneMatch.context.includes('Soninké: kári'), 'Une requête avec ton explicite ne doit pas fusionner deux formes distinctes');

const tonelessMatch = vm.runInContext("buildLocalCorpusContext('kari')", sandbox);
assert(tonelessMatch.context.includes('Soninké: kàri') && tonelessMatch.context.includes('Soninké: kári'), 'Une saisie sans ton peut retrouver plusieurs formes candidates sans en imposer une');

const shortSoninkeMatch = vm.runInContext("buildLocalCorpusContext('di')", sandbox);
assert(shortSoninkeMatch.context.includes('Soninké: di'), 'Les formes soninkées courtes ne doivent pas être éliminées par le filtre de tokens français');

for (const [form, id] of [['A', 'short-pronoun-a'], ['I', 'short-pronoun-i'], ['O', 'short-pronoun-o']]) {
  const match = vm.runInContext("buildLocalCorpusContext(" + JSON.stringify(form) + ")", sandbox);
  assert(match.context.includes("Soninké: " + form), "Le pronom soninké autonome " + form + " doit être recherché");
  assert(match.sources.some(source => source.id === id), "La référence lexicale exacte doit accompagner le pronom " + form);
}
const frenchAuxiliary = vm.runInContext("buildLocalCorpusContext('a mangé')", sandbox);
assert(!frenchAuxiliary.context.includes('Soninké: A'),
  "L’auxiliaire français « a » ne doit pas déclencher seul le pronom soninké A");
const soninkePronounPhrase = vm.runInContext("buildLocalCorpusContext('A xari')", sandbox);
assert(soninkePronounPhrase.context.includes('Soninké: A'),
  "Le pronom court A doit rester recherchable dans une séquence contenant une autre forme soninkée connue");
assert(soninkePronounPhrase.context.includes('Soninké: xari'),
  "La recherche d’une séquence soninkée doit conserver l’autre forme connue");
assert.match(js, /sources:\s*\[[^\]]*\]\.slice\(0,\s*10\)/,
  "Le navigateur doit respecter la limite de 10 références acceptée par l’API");

// Fermeture globale : l'état accessible de l'Académie doit suivre la fermeture visuelle.
const closeAllModalsSource = js.slice(js.indexOf('function closeAllModals()'), js.indexOf('function openVoicePanel()'));
assert(closeAllModalsSource.includes('academyModal.setAttribute("aria-hidden", "true")'),
  'La fermeture globale doit masquer l’Académie aux technologies d’assistance');
assert(closeAllModalsSource.includes('$("#academy-btn")?.setAttribute("aria-expanded", "false")'),
  'La fermeture globale doit réinitialiser aria-expanded du bouton Académie');
assert(closeAllModalsSource.includes('syncNavActiveState()'),
  'La fermeture globale doit synchroniser les états de navigation');
assert(closeAllModalsSource.includes('$$(".modal-overlay.visible")'),
  'La fermeture globale doit parcourir toutes les fenêtres visibles, pas un seul élément DOM');
const academyScript = fs.readFileSync('academy.js', 'utf8');
assert(academyScript.includes('$("#academy-close")?.focus()'),
  'L’ouverture de l’Académie doit placer le focus dans la fenêtre');
assert(academyScript.includes("event.key !== \"Tab\""),
  'La fenêtre Académie doit intercepter la navigation Tab pour garder le focus dans la fenêtre');
assert(academyScript.includes('button.focus()'),
  'La fermeture de l’Académie doit rendre le focus au bouton déclencheur');
assert(html.includes('aria-labelledby="academy-title" tabindex="-1"'),
  'La boîte de dialogue Académie doit être focalisable programmatiquement');
assert(/src="app\.js\?v=[^"]+"/.test(html),
  'Le script principal doit conserver un paramètre de version pour renouveler le cache après les correctifs');
assert(css.includes('.academy-pagination .setting-info { flex:1 1 100%; order:-1; }'),
  'Sur mobile, le libellé de pagination doit occuper sa propre ligne');
assert(css.includes('.academy-pagination button { flex:1; min-width:0; min-height:44px; }'),
  'Les commandes de pagination doivent rester accessibles au toucher sur petit écran');
assert(js.includes('if (academyWasOpen) $("#academy-btn")?.focus()'),
  'La fermeture de l’Académie avec Échap doit rendre le focus au bouton déclencheur');

console.log('UI minimalist redesign, 4-tab reorganization & color palette tests passed!');


// 6. Contrat structurel de l'Académie Soninké (sans modifier son interface).
const academyModal = extractElementById(html, 'academy-modal');
assert(academyModal, 'La fenêtre Académie doit exister');
const academySidebar = extractElementById(html, 'sidebar');
assert(academySidebar && academySidebar.includes('id="academy-btn" data-open-panel="academy-modal"'),
  'Le bouton Académie doit être raccordé à son panneau dans la navigation commune');
assert(html.includes('id="academy-modal" aria-hidden="true"'),
  'La modale Académie doit commencer masquée pour les technologies d’assistance');
for (const target of ['voice-modal', 'academy-modal', 'dictionary-modal', 'favorites-modal', 'settings-modal']) {
  assert(academySidebar.includes('data-open-panel="' + target + '"') || target === 'academy-modal' && academySidebar.includes('data-open-panel="academy-modal"'),
    'La navigation doit déclarer sa cible : ' + target);
  assert(html.includes('id="' + target + '"'), 'La cible de navigation doit exister : ' + target);
}

assert.match(academyModal, /role="dialog"[^>]*aria-modal="true"/,
  'La fenêtre Académie doit être annoncée comme dialogue modal accessible');
assert(academyModal.includes('aria-labelledby="academy-title"'),
  'Le dialogue doit être relié à son titre accessible');
for (const id of [
  'academy-title', 'academy-close', 'academy-progress-label', 'academy-progress-bar',
  'academy-note', 'academy-lessons', 'academy-prev', 'academy-next',
  'academy-page-label', 'academy-quiz', 'academy-quiz-step', 'academy-quiz-question',
  'academy-quiz-options', 'academy-quiz-feedback', 'academy-quiz-next'
]) {
  assert(academyModal.includes('id="' + id + '"'), 'Élément Académie requis : ' + id);
}
for (const level of ['debutant', 'elementaire', 'intermediaire', 'avance', 'maitrise']) {
  assert(academyModal.includes('data-academy-level="' + level + '"'),
    'Le parcours doit conserver le niveau : ' + level);
}
assert.match(academyModal, /aria-live="polite"/,
  'La progression et les retours du quiz doivent être annoncés aux technologies d’assistance');
assert.match(css, /@media\s*\(max-width:\s*560px\)\s*\{[^}]*\.academy-levels\s*\{[^}]*repeat\(3,minmax\(0,1fr\)\)/s,
  'Les niveaux doivent passer sur une grille adaptée aux petits écrans');
assert(css.includes('@media (max-width:560px)') &&
  css.includes('.academy-lesson { grid-template-columns:1fr; }'),
  'Les cartes de leçon doivent s’empiler sur petit écran');
assert.match(css, /\.academy-lesson\s*\{[^}]*grid-template-columns:\s*minmax\(0,1fr\)\s+auto/s,
  'La carte de leçon doit autoriser le rétrécissement du contenu sans débordement horizontal');


// 7. Régressions d'ouverture de l'Académie et de disponibilité du chargement.
// Les événements doivent être installés avant toute opération de stockage / chargement.
const initBlock = js.slice(js.indexOf('async function init()'), js.indexOf('init();', js.indexOf('async function init()')));
assert(initBlock.indexOf('initEvents();') >= 0, 'Le démarrage doit installer les événements');
assert(initBlock.indexOf('initEvents();') < initBlock.indexOf('initTheme();'),
  'Les interactions doivent être installées avant le chargement du thème');
assert(initBlock.indexOf('initEvents();') < initBlock.indexOf('loadConversations();'),
  'Les interactions doivent être installées avant la lecture des conversations');

// 7. Régressions d'ouverture de l'Académie et de disponibilité du chargement.
assert.match(academyJs, /button\.addEventListener\(["']click["']/,
  'Le bouton Académie doit recevoir directement son gestionnaire de clic');

// 7b. Test comportemental : un clic simulé doit rendre la modale visible.
function academyMockElement(id = '') {
  const classes = new Set();
  const attrs = new Map();
  const listeners = new Map();
  const element = {
    id, textContent: '', innerHTML: '', disabled: false, style: {},
    classList: {
      add: (...values) => values.forEach(value => classes.add(value)),
      remove: (...values) => values.forEach(value => classes.delete(value)),
      contains: value => classes.has(value),
      toggle: (value, force) => {
        const enabled = force === undefined ? !classes.has(value) : !!force;
        if (enabled) classes.add(value); else classes.delete(value);
        return enabled;
      }
    },
    setAttribute: (name, value) => attrs.set(name, String(value)),
    getAttribute: name => attrs.get(name) ?? null,
    addEventListener: (name, callback) => {
      if (!listeners.has(name)) listeners.set(name, []);
      listeners.get(name).push(callback);
    },
    dispatch: (name, event = {}) => {
      for (const callback of listeners.get(name) || []) {
        callback({ preventDefault() {}, target: element, currentTarget: element, ...event });
      }
    },
    querySelector: () => null,
    querySelectorAll: () => [],
    focus: () => {
      element.focused = true;
      academyDocument.activeElement = element;
    },
  };
  return element;
}
const academyElements = new Map();
const academyDocument = {
  readyState: 'complete',
  body: { style: {} },
  querySelector(selector) {
    if (!academyElements.has(selector)) academyElements.set(selector, academyMockElement(selector.replace(/^#/, '')));
    return academyElements.get(selector);
  },
  querySelectorAll: () => [],
  addEventListener: () => {},
};
const academySandbox = {
  document: academyDocument,
  localStorage: { getItem: () => null, setItem: () => {} },
  console,
};
vm.createContext(academySandbox);
vm.runInContext(academyJs, academySandbox);
const academyButton = academyDocument.querySelector('#academy-btn');
const academyDialog = academyDocument.querySelector('#academy-modal');
academyButton.dispatch('click');
assert.equal(academyDialog.classList.contains('visible'), true,
  'Un clic sur le bouton doit rendre la modale Académie visible');
assert.equal(academyDialog.getAttribute('aria-hidden'), 'false',
  'La modale doit être exposée après le clic');
assert.equal(academyButton.getAttribute('aria-expanded'), 'true',
  'Le bouton doit refléter l’ouverture de la modale');
assert.equal(academyButton.classList.contains('active'), true,
  'Le bouton Académie doit refléter visuellement son état ouvert');
const academyClose = academyDocument.querySelector('#academy-close');
assert.equal(academyClose.focused, true,
  'Le focus doit entrer dans l’Académie à son ouverture');
academyClose.dispatch('click');
assert.equal(academyDialog.classList.contains('visible'), false,
  'Le bouton de fermeture doit masquer la modale Académie');
assert.equal(academyDialog.getAttribute('aria-hidden'), 'true',
  'La fermeture doit masquer la modale aux technologies d’assistance');
assert.equal(academyButton.getAttribute('aria-expanded'), 'false',
  'Le bouton doit refléter la fermeture de la modale');
assert.equal(academyButton.classList.contains('active'), false,
  'Le bouton Académie ne doit plus rester actif après fermeture');
assert.equal(academyButton.focused, true,
  'La fermeture doit rendre le focus au bouton qui a ouvert l’Académie');

// La fermeture par clic sur le fond doit produire le même état accessible.
academyButton.dispatch('click');
assert.equal(academyDialog.classList.contains('visible'), true,
  'La modale doit pouvoir être rouverte après une fermeture');
academyDialog.dispatch('click', { target: academyDialog });
assert.equal(academyDialog.classList.contains('visible'), false,
  'Un clic sur le fond de la modale doit la fermer');
assert.equal(academyDialog.getAttribute('aria-hidden'), 'true',
  'La fermeture par le fond doit mettre à jour aria-hidden');
assert.equal(academyButton.getAttribute('aria-expanded'), 'false',
  'La fermeture par le fond doit réinitialiser aria-expanded');
assert.equal(academyButton.focused, true,
  'La fermeture par le fond doit également rendre le focus au bouton Académie');

// Si aucun élément interne n'est focalisable, Tab doit rester dans la boîte de dialogue.
academyButton.dispatch('click');
let tabPrevented = false;
academyDialog.dispatch('keydown', {
  key: 'Tab',
  preventDefault() { tabPrevented = true; }
});
assert.equal(tabPrevented, true,
  'La navigation Tab doit être interceptée lorsque la modale ne contient aucun contrôle focalisable');

for (const id of ['academy-prev', 'academy-next', 'academy-quiz-next']) {
  assert(academyJs.includes(`$("#${id}")?.addEventListener("click"`),
    `La commande ${id} doit avoir un gestionnaire de clic`);
}
assert(academyJs.includes('document.querySelectorAll("[data-academy-level]")'),
  'Les sélecteurs de niveaux doivent être interactifs');
assert(academyJs.includes('$("#academy-lessons")?.addEventListener("click"'),
  'Les actions des leçons doivent être prises en charge par délégation');
assert(academyJs.includes('$("#academy-quiz-options")?.addEventListener("click"'),
  'Les réponses du quiz doivent être prises en charge par délégation');
assert.match(academyJs, /modal\.classList\.add\("visible"\)/,
  "L'ouverture de l'Académie doit rendre sa modale visible");
assert.match(academyJs, /modal\.setAttribute\("aria-hidden", "false"\)/,
  "La modale doit être annoncée comme visible aux technologies d'assistance");
assert.match(js, /AbortController[\s\S]*?setTimeout\(\(\) => controller\.abort\(\), 10000\)/,
  'Le chargement d’une ressource statique ne doit pas rester bloqué indéfiniment');


// 6. Le référentiel sénégalais distingue strictement ñ et ɲ ; les sources restent internes.
assert.notEqual(
  vm.runInContext("normalizeLexicalKey('xaña')", sandbox),
  vm.runInContext("normalizeLexicalKey('xaɲa')", sandbox),
  'La graphie sénégalaise ñ ne doit pas être fusionnée avec la graphie ɲ'
);
const approvedLexiconText = fs.readFileSync('data/source/liste-lexicale-validee-2026-10-25.csv', 'utf8');
const approvedLexiconRows = vm.runInContext(`parseCSV(${JSON.stringify(approvedLexiconText)}, ';')`, sandbox);
for (const form of ['befe','buki','toori','xamu','xayi','bori','burunjaaji','joppe','tene','jin-xulle','xaye','tinne','yogo','baawo','tugume','aliyatiime','tone','teppu','buga','bexiile','toxono','xaña','yaxi']) {
  assert(approvedLexiconRows.some(row => row.soninke === form), `La forme validée ${form} doit être présente dans le flux lexical actif`);
}
const approvedHomonymsText = fs.readFileSync('data/source/lexique-homonymes-valides-2026-10-25.csv', 'utf8');
const approvedHomonymsRows = vm.runInContext(`parseCSV(${JSON.stringify(approvedHomonymsText)}, ';')`, sandbox);
assert(approvedHomonymsRows.some(row => row.soninke === 'texe' && /natte/i.test(row.francais)), 'Le sens nominal de texe doit rester dans le registre d’homonymes déjà validé');
assert(approvedHomonymsRows.some(row => row.soninke === 'texe' && /fermer/i.test(row.francais)), 'Le sens verbal de texe doit rester dans le registre d’homonymes déjà validé');
assert(approvedHomonymsRows.some(row => row.soninke === 'timi' && /jouer un instrument/i.test(row.francais)), 'Le sens musical de timi doit rester dans le registre d’homonymes déjà validé');
const sourceHiddenMarkup = vm.runInContext("formatEntryBullet({ soninke: 'buki', francais: 'livre', categorie: 'objet', statut: 'valide_par_referent_linguistique', source: 'INTERNAL_SOURCE_SECRET' })", sandbox);
assert(!sourceHiddenMarkup.includes('INTERNAL_SOURCE_SECRET'), 'La provenance ne doit jamais apparaître dans l’interface publique');

/* 7. Les modules secondaires sont chargés à la demande, sans bloquer le démarrage du chat. */
const initialScriptSources = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(match => match[1]);
const featureLoaderScript = initialScriptSources.filter(src => /(?:^|\/)feature-loader\.js\?v=/.test(src));
assert.equal(featureLoaderScript.length, 1, 'Le chargeur des modules secondaires doit être inclus une seule fois');
assert.equal(featureLoaderScript[0].split('?v=')[1], '20261228-lazy-secondary-1',
  'Le chargeur doit utiliser son cache-buster dédié');
assert.equal(initialScriptSources.some(src => /(?:^|\/)(?:academy-level-registry|academy|academy-practice|an-dutu(?:-[^/]+)?)\.js\?v=/.test(src)), false,
  'Aucun script de l’Académie ou An Dutu ne doit être chargé au premier affichage');
const academyMainUrl = 'academy.js?v=20261221-academy-runtime-3';
const academyPracticeUrl = 'academy-practice.js?v=20261227-tap-answer-2';
const academyRegistryUrl = 'academy-level-registry.js?v=20261222-level-registry-1';
const anDutuUrls = [
  'an-dutu-media.js?v=20261221-an-dutu-media-2',
  'an-dutu-media-archive.js?v=20261221-an-dutu-archive-1',
  'an-dutu-backup-crypto.js?v=20261221-an-dutu-crypto-1',
  'an-dutu-review.js?v=20261221-an-dutu-review-1',
  'an-dutu.js?v=20261222-an-dutu-restore-2'
];
for (const url of [academyRegistryUrl, academyMainUrl, academyPracticeUrl, ...anDutuUrls]) {
  assert(featureLoaderJs.includes(url), 'Le chargeur différé doit conserver la ressource et sa version : ' + url);
}
assert(featureLoaderJs.indexOf(academyRegistryUrl) < featureLoaderJs.indexOf(academyMainUrl)
  && featureLoaderJs.indexOf(academyMainUrl) < featureLoaderJs.indexOf(academyPracticeUrl),
  'Les dépendances de l’Académie doivent rester chargées dans leur ordre historique');
assert(anDutuUrls.every((url, index) => index === 0 || featureLoaderJs.indexOf(anDutuUrls[index - 1]) < featureLoaderJs.indexOf(url)),
  'Les dépendances An Dutu doivent rester chargées dans leur ordre historique');
assert.match(academyPracticeJs, /document\.readyState === "loading"[\s\S]*else observeLessons\(\)/,
  'Les exercices doivent aussi s’initialiser si le module est chargé après DOMContentLoaded');

// Audio explorer: paginate rather than silently truncating the validated voice archive.
assert.match(js, /let dictAudioDisplayLimit = MAX_DISPLAY/,
  'Le lecteur audio doit suivre la pagination des enregistrements');
assert.match(js, /const allMatchingAudios = state\.audioList/,
  'Le filtrage doit conserver la totalité des audios correspondants avant affichage');
assert.match(js, /allMatchingAudios\.slice\(0, dictAudioDisplayLimit\)/,
  'Le lecteur doit afficher une page des résultats complets');
assert.ok(js.includes('Afficher les ${nextCount} enregistrements suivants'),
  'Le lecteur doit proposer une commande pour afficher la page suivante');
assert.match(js, /dictAudioDisplayLimit \+= MAX_DISPLAY/,
  'La pagination doit permettre de parcourir tous les enregistrements sans plafond de 100');
